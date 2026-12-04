import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { attendanceDeviceRepository as repo, PersonRecord, Tx } from "./attendance-device.repo";
import { attendanceDeviceService as service } from "./attendance-device.service";

type Repo = typeof repo;
const restore: Array<() => void> = [];
const stub = <K extends keyof Repo>(key: K, value: Repo[K]) => {
  const previous = repo[key];
  restore.push(() => {
    repo[key] = previous;
  });
  repo[key] = value;
};

afterEach(() => {
  for (const undo of restore.splice(0).reverse()) undo();
});

const person = (id: string, fullname: string, extra: Partial<PersonRecord> = {}): PersonRecord => ({
  id,
  fullname,
  username: null,
  phone: `98${id}`,
  role: "student",
  biometricId: null,
  isActive: true,
  departmentId: null,
  department: null,
  studentProfile: null,
  ...extra,
});

test("bulk link previews every row and writes nothing without confirm", async () => {
  const ram = person("u1", "Ram Sharma", { username: "ram" });
  const sita = person("u2", "Sita Rai", { username: "sita" });
  const hari = person("u3", "Hari KC", { username: "hari", biometricId: "9" });
  const gita = person("u4", "Gita Thapa", { username: "gita" });
  const people = [ram, sita, hari, gita];

  stub("findUsersByIdentifiers", async (identifiers) => people.filter((user) => identifiers.includes(user.username!)));
  stub("findUsersByIds", async () => []);
  stub("findUsersByBiometricIds", async (ids) => people.filter((user) => ids.includes(user.biometricId!)));
  stub("punchStatsById", (async () => [{ biometricId: "23", _count: { _all: 40 } }]) as never);
  stub("applyLinkChanges", async () => {
    throw new Error("must not write");
  });

  const result = await service.bulkLink(
    {
      confirm: false,
      rows: [
        { deviceUserId: "23", userIdentifier: "ram" },
        { deviceUserId: "9", userIdentifier: "sita" },
        { deviceUserId: "9", userIdentifier: "hari" },
        { deviceUserId: "30", userIdentifier: "nobody" },
        { deviceUserId: "31", userIdentifier: "gita" },
        { deviceUserId: "31", userIdentifier: "ram" },
      ],
    },
    "admin"
  );

  assert.equal(result.applied, false);
  assert.deepEqual(
    result.rows.map((row) => row.status),
    ["conflict", "conflict", "unchanged", "not_found", "conflict", "conflict"]
  );
  assert.equal(result.rows[0].punchesToAttach, 40);
  assert.match(result.rows[1].message!, /linked to Hari KC/);
  assert.deepEqual(result.summary, { ok: 0, unchanged: 1, conflict: 4, notFound: 1 });
});

test("bulk link marks clean rows ok", async () => {
  const ram = person("u1", "Ram Sharma", { studentProfile: { admissionNumber: "A-1" } as PersonRecord["studentProfile"] });
  stub("findUsersByIdentifiers", async () => [ram]);
  stub("findUsersByIds", async () => []);
  stub("findUsersByBiometricIds", async () => []);
  stub("punchStatsById", (async () => []) as never);

  const result = await service.bulkLink({ confirm: false, rows: [{ deviceUserId: "23", userIdentifier: "A-1" }] }, "admin");

  assert.equal(result.rows[0].status, "ok");
  assert.equal(result.rows[0].userId, "u1");
});

test("link writes clear old IDs before setting new ones, then move punches", async () => {
  const calls: string[] = [];
  const tx = {
    user: {
      updateMany: async (args: unknown) => {
        calls.push(`clear ${JSON.stringify(args)}`);
        return { count: 2 };
      },
      update: async (args: { where: { id: string }; data: { biometricId: string } }) => {
        calls.push(`set ${args.where.id}=${args.data.biometricId}`);
        return {};
      },
    },
    attendanceLog: {
      updateMany: async (args: { where: Record<string, unknown>; data: { userId: string | null } }) => {
        calls.push(`move ${args.where.biometricId} ${String(args.where.userId)}->${String(args.data.userId)}`);
        return { count: 3 };
      },
    },
  } as unknown as Tx;

  const moved = await repo.applyLinkChanges(
    tx,
    [
      { userId: "ram", before: "1", after: "2" },
      { userId: "sita", before: "2", after: "1" },
    ],
    [{ deviceUserId: "1", fromUserId: "ram", toUserId: "sita", since: null }]
  );

  assert.match(calls[0], /^clear .*"ram","sita"/);
  assert.deepEqual(calls.slice(1), ["set ram=2", "set sita=1", "move 1 ram->sita", "move 1 null->sita"]);
  assert.deepEqual(moved, [6]);
});
