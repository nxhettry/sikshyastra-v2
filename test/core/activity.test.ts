import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Prisma } from "@/lib/generated/prisma/client";
import { changedFields, logActivity } from "@/lib/server/core/activity";
import { db } from "@/lib/server/core/db";
import { runWithSchool } from "@/lib/server/core/tenant";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

let a: string;
let b: string;
let user: string;

beforeEach(async () => {
  await resetTables();
  a = (await createSchool("koshi")).id;
  b = (await createSchool("gandaki")).id;
  user = await runWithSchool(a, async () => (await db().user.create({ data: { schoolId: a, kind: "STAFF", nameEn: "Ram", phone: "+9779800000001" } })).id);
});

describe("logActivity", () => {
  it("writes the actor, entity, request meta and scrubs secrets", async () => {
    await runWithSchool(a, () =>
      logActivity(db(), {
        action: "users.password.reset",
        actor: { kind: "user", userId: user },
        entity: "user",
        entityId: user,
        before: { passwordHash: "x", mustChangePassword: false },
        after: { passwordHash: "y", mustChangePassword: true, version: 2n },
        meta: { ip: "103.10.28.1", requestId: "req-1" },
      }),
    );
    const [row] = await runWithSchool(a, () => db().activityLog.findMany());
    expect(row).toMatchObject({
      schoolId: a,
      actorUserId: user,
      entity: "user",
      entityId: user,
      before: { mustChangePassword: false },
      after: { mustChangePassword: true, version: "2" },
      ip: "103.10.28.1",
      requestId: "req-1",
    });
    expect(JSON.stringify([row?.before, row?.after])).not.toContain("passwordHash");
  });

  it("commits and rolls back with the caller's transaction", async () => {
    await expect(
      runWithSchool(a, () =>
        db().$transaction(async (tx) => {
          await logActivity(tx, { action: "fees.receipt.void", actor: { kind: "system" } });
          throw new Error("void failed");
        }),
      ),
    ).rejects.toThrow("void failed");
    expect(await runWithSchool(a, () => db().activityLog.count())).toBe(0);
  });

  it("is per school", async () => {
    await runWithSchool(a, () => logActivity(db(), { action: "settings.update", actor: { kind: "system" } }));
    expect(await runWithSchool(b, () => db().activityLog.count())).toBe(0);
  });

  it("refuses a malformed action", async () => {
    await expect(runWithSchool(a, () => logActivity(db(), { action: "Bad Action", actor: { kind: "system" } }))).rejects.toThrow();
  });
});

describe("changedFields", () => {
  it("keeps only what moved", () => {
    const before = { name: "A", fee: new Prisma.Decimal("100.00"), dueOn: new Date("2026-01-01"), tags: ["x"] };
    expect(
      changedFields(before, { name: "A", fee: new Prisma.Decimal("100"), dueOn: new Date("2026-01-02"), tags: ["x"] }),
    ).toEqual({ before: { dueOn: before.dueOn }, after: { dueOn: new Date("2026-01-02") } });
  });

  it("is null when nothing changed", () => {
    expect(changedFields({ a: 1 }, { a: 1, b: undefined } as { a: number })).toBeNull();
  });
});
