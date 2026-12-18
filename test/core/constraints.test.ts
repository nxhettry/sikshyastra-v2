import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/server/core/db";
import { runAsPlatform, runWithSchool } from "@/lib/server/core/tenant";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

let school: string;

beforeEach(async () => {
  await resetTables();
  school = (await createSchool("koshi")).id;
});

describe("database constraints", () => {
  it("activity log is append-only", async () => {
    const row = await runWithSchool(school, () => db().activityLog.create({ data: { schoolId: school, action: "settings.update" } }));
    await expect(runWithSchool(school, () => db().activityLog.update({ where: { id: row.id }, data: { reason: "x" } }))).rejects.toThrow();
    await expect(runWithSchool(school, () => db().activityLog.deleteMany())).rejects.toThrow();
  });

  it("usernames and emails are unique per school regardless of case", async () => {
    await runWithSchool(school, () => db().user.create({ data: { schoolId: school, kind: "STAFF", nameEn: "A", username: "Ram.K", email: "ram@x.np" } }));
    await expect(
      runWithSchool(school, () => db().user.create({ data: { schoolId: school, kind: "STAFF", nameEn: "B", username: "ram.k" } })),
    ).rejects.toThrow();
    await expect(
      runWithSchool(school, () => db().user.create({ data: { schoolId: school, kind: "STAFF", nameEn: "C", email: "RAM@x.np" } })),
    ).rejects.toThrow();
  });

  it("a user needs a login identifier and an active user needs a password", async () => {
    await expect(runWithSchool(school, () => db().user.create({ data: { schoolId: school, kind: "STAFF", nameEn: "Nobody" } }))).rejects.toThrow();
    await expect(
      runWithSchool(school, () => db().user.create({ data: { schoolId: school, kind: "STAFF", nameEn: "A", phone: "+9779811111111", status: "ACTIVE" } })),
    ).rejects.toThrow();
  });

  it("school slugs are lowercase subdomain labels", async () => {
    await expect(createSchool("Bad_Slug")).rejects.toThrow();
    await expect(createSchool("ab")).rejects.toThrow();
  });

  it("the last active platform owner cannot be deactivated", async () => {
    const owner = await runAsPlatform(() =>
      db().platformUser.create({
        data: { email: "owner@sikshyastra.com", name: "Owner", role: "OWNER", passwordHash: "x", totpSecretEnc: Buffer.alloc(1) },
      }),
    );
    await expect(
      runAsPlatform(() => db().platformUser.update({ where: { id: owner.id }, data: { isActive: false } })),
    ).rejects.toThrow();
  });

  it("only one live job per dedupe key", async () => {
    const job = () => ({ schoolId: school, type: "REMINDERS", payload: {}, dedupeKey: "fees-2083-09" });
    await runWithSchool(school, () => db().job.create({ data: job() }));
    await expect(runWithSchool(school, () => db().job.create({ data: job() }))).rejects.toThrow();
  });
});
