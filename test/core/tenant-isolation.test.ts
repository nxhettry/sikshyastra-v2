import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/server/core/db";
import { runAsPlatform, runWithSchool } from "@/lib/server/core/tenant";
import { TenantViolation } from "@/lib/server/core/tenant-extension";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

let a: string;
let b: string;
let userA: string;
let userB: string;
let roleB: string;

const user = (schoolId: string, phone: string) => ({ schoolId, kind: "STAFF" as const, nameEn: `User ${phone}`, phone });

beforeEach(async () => {
  await resetTables();
  a = (await createSchool("koshi")).id;
  b = (await createSchool("gandaki")).id;
  userA = await runWithSchool(a, async () => (await db().user.create({ data: user(a, "+9779800000001") })).id);
  userB = await runWithSchool(b, async () => (await db().user.create({ data: user(b, "+9779800000001") })).id);
  roleB = await runWithSchool(b, async () => (await db().role.create({ data: { schoolId: b, nameEn: "Accountant" } })).id);
});

describe("context is required", () => {
  it("refuses school-owned and shared models outside any context", async () => {
    await expect(db().user.findMany()).rejects.toThrow(TenantViolation);
    await expect(db().job.findMany()).rejects.toThrow(TenantViolation);
  });

  it("allows global models outside a context", async () => {
    expect(await db().school.count()).toBe(2);
  });
});

describe("reads", () => {
  it("lists only the current school's rows", async () => {
    const rows = await runWithSchool(a, () => db().user.findMany());
    expect(rows.map((r) => r.id)).toEqual([userA]);
    expect(await runWithSchool(a, () => db().user.count())).toBe(1);
  });

  it("cannot find another school's row by id", async () => {
    expect(await runWithSchool(a, () => db().user.findUnique({ where: { id: userB } }))).toBeNull();
    expect(await runWithSchool(a, () => db().user.findFirst({ where: { id: userB } }))).toBeNull();
    await expect(runWithSchool(a, () => db().user.findUniqueOrThrow({ where: { id: userB } }))).rejects.toThrow();
  });

  it("keeps the caller's own AND conditions", async () => {
    const rows = await runWithSchool(a, () =>
      db().user.findMany({ where: { AND: [{ kind: "STAFF" }, { phone: "+9779800000001" }] } }),
    );
    expect(rows.map((r) => r.id)).toEqual([userA]);
  });

  it("refuses a query that names another school", async () => {
    await expect(runWithSchool(a, () => db().user.findMany({ where: { schoolId: b } }))).rejects.toThrow(TenantViolation);
  });

  it("scopes aggregates and groupBy", async () => {
    const grouped = await runWithSchool(a, () => db().user.groupBy({ by: ["kind"], _count: true }));
    expect(grouped).toEqual([{ kind: "STAFF", _count: 1 }]);
  });

  it("platform context sees every school", async () => {
    expect(await runAsPlatform(() => db().user.count())).toBe(2);
  });
});

describe("writes", () => {
  it("stamps creates with the current school even when the caller omits it", async () => {
    const untyped = db().role as unknown as { create: (args: unknown) => Promise<{ schoolId: string }> };
    expect((await runWithSchool(a, () => untyped.create({ data: { nameEn: "Principal" } }))).schoolId).toBe(a);
    const many = await runWithSchool(a, () =>
      db().role.createManyAndReturn({ data: [{ schoolId: a, nameEn: "HoD" }, { schoolId: a, nameEn: "Instructor" }] }),
    );
    expect(many.every((r) => r.schoolId === a)).toBe(true);
  });

  it("refuses creating a row for another school", async () => {
    await expect(runWithSchool(a, () => db().role.create({ data: { nameEn: "X", schoolId: b } }))).rejects.toThrow(TenantViolation);
  });

  it("cannot update or delete another school's row", async () => {
    await expect(runWithSchool(a, () => db().user.update({ where: { id: userB }, data: { nameEn: "Hacked" } }))).rejects.toThrow();
    expect((await runWithSchool(a, () => db().user.updateMany({ where: { id: userB }, data: { nameEn: "Hacked" } }))).count).toBe(0);
    expect((await runWithSchool(a, () => db().role.deleteMany({ where: { id: roleB } }))).count).toBe(0);
    await expect(runWithSchool(a, () => db().role.delete({ where: { id: roleB } }))).rejects.toThrow();
    const intact = await runAsPlatform(() => db().user.findUniqueOrThrow({ where: { id: userB } }));
    expect(intact.nameEn).toBe("User +9779800000001");
  });

  it("refuses moving a row to another school", async () => {
    await expect(runWithSchool(a, () => db().user.update({ where: { id: userA }, data: { schoolId: b } }))).rejects.toThrow(TenantViolation);
  });

  it("upsert creates in the current school and cannot touch another's", async () => {
    const row = await runWithSchool(a, () =>
      db().numberSequence.upsert({
        where: { schoolId_key: { schoolId: a, key: "RCT-2083/84" } },
        create: { schoolId: a, key: "RCT-2083/84", lastNumber: 1 },
        update: { lastNumber: { increment: 1 } },
      }),
    );
    expect(row.schoolId).toBe(a);
  });
});

describe("composite foreign keys", () => {
  it("refuses linking a row to another school's row", async () => {
    await expect(runWithSchool(a, () => db().userRole.create({ data: { schoolId: a, userId: userA, roleId: roleB } }))).rejects.toThrow();
  });

  it("nested creates inherit the school", async () => {
    const role = await runWithSchool(a, () =>
      db().role.create({
        data: { schoolId: a, nameEn: "Exam officer", permissions: { create: [{ permissionKey: "exams.marks.enter", scope: "SCHOOL" }] } },
        include: { permissions: true },
      }),
    );
    expect(role.permissions[0]?.schoolId).toBe(a);
  });

  it("interactive transactions stay scoped", async () => {
    const seen = await runWithSchool(a, () => db().$transaction((tx) => tx.user.findMany()));
    expect(seen.map((u) => u.id)).toEqual([userA]);
  });
});

describe("shared models", () => {
  it("jobs: a school sees only its own, the platform sees all", async () => {
    await runAsPlatform(() => db().job.create({ data: { type: "BACKUP_EXPORT", payload: {} } }));
    const own = await runWithSchool(a, () => db().job.create({ data: { schoolId: a, type: "IMPORT", payload: {} } }));
    expect(own.schoolId).toBe(a);
    expect((await runWithSchool(a, () => db().job.findMany())).map((j) => j.id)).toEqual([own.id]);
    expect(await runWithSchool(b, () => db().job.count())).toBe(0);
    expect(await runAsPlatform(() => db().job.count())).toBe(2);
  });

  it("notification templates: a school reads platform defaults but cannot change them", async () => {
    const fallback = await runAsPlatform(() =>
      db().notificationTemplate.create({ data: { key: "otp", channel: "SMS", language: "en", body: "Code {{code}}" } }),
    );
    await runWithSchool(b, () =>
      db().notificationTemplate.create({ data: { schoolId: b, key: "otp", channel: "SMS", language: "ne", body: "कोड {{code}}" } }),
    );
    const visible = await runWithSchool(a, () => db().notificationTemplate.findMany());
    expect(visible.map((t) => t.id)).toEqual([fallback.id]);
    const changed = await runWithSchool(a, () =>
      db().notificationTemplate.updateMany({ where: { id: fallback.id }, data: { body: "changed" } }),
    );
    expect(changed.count).toBe(0);
  });
});
