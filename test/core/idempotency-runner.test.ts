import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db, type Tx } from "@/lib/server/core/db";
import { idempotent } from "@/lib/server/core/idempotency-runner";
import { currentSchoolId, runWithSchool } from "@/lib/server/core/tenant";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

let a: string;
let b: string;
let userA: string;
let userB: string;

beforeEach(async () => {
  await resetTables();
  a = (await createSchool("koshi")).id;
  b = (await createSchool("gandaki")).id;
  userA = await runWithSchool(a, async () => (await db().user.create({ data: { schoolId: a, kind: "STAFF", nameEn: "A", phone: "+9779800000001" } })).id);
  userB = await runWithSchool(b, async () => (await db().user.create({ data: { schoolId: b, kind: "STAFF", nameEn: "B", phone: "+9779800000001" } })).id);
});

const request = (userId: string, body: unknown = { amount: "100.00" }) => ({
  userId,
  key: "key-0001-abcdef",
  method: "POST",
  route: "/api/test",
  body,
});

const createRole = (name: string) => async (tx: Tx) => {
  const role = await tx.role.create({ data: { schoolId: currentSchoolId(), nameEn: name } });
  return { status: 201, body: { id: role.id } };
};

describe("idempotent", () => {
  it("runs once and replays the stored response", async () => {
    const first = await runWithSchool(a, () => idempotent(request(userA), createRole("R1")));
    const second = await runWithSchool(a, () => idempotent(request(userA), createRole("R1")));
    expect(first).toMatchObject({ status: 201, replayed: false });
    expect(second).toEqual({ ...first, replayed: true });
    expect(await runWithSchool(a, () => db().role.count())).toBe(1);
  });

  it("refuses the same key for a different body", async () => {
    await runWithSchool(a, () => idempotent(request(userA), createRole("R1")));
    await expect(runWithSchool(a, () => idempotent(request(userA, { amount: "200.00" }), createRole("R2")))).rejects.toMatchObject({
      code: "IDEMPOTENCY_MISMATCH",
    });
  });

  it("frees the key when the work fails", async () => {
    await expect(runWithSchool(a, () => idempotent(request(userA), () => Promise.reject(new Error("boom"))))).rejects.toThrow("boom");
    const retry = await runWithSchool(a, () => idempotent(request(userA), createRole("R1")));
    expect(retry.replayed).toBe(false);
  });

  it("keys are per school: the same key in another school runs separately", async () => {
    await runWithSchool(a, () => idempotent(request(userA), createRole("R1")));
    const other = await runWithSchool(b, () => idempotent(request(userB), createRole("R1")));
    expect(other.replayed).toBe(false);
  });

  it("concurrent duplicates run the work once", async () => {
    const results = await runWithSchool(a, () =>
      Promise.all([idempotent(request(userA), createRole("R1")), idempotent(request(userA), createRole("R1"))]),
    );
    expect(results.filter((r) => r.replayed)).toHaveLength(1);
    expect(await runWithSchool(a, () => db().role.count())).toBe(1);
  });
});
