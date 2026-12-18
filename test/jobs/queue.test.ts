import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/server/core/db";
import { cancelJob, enqueueJob, getJobStatus } from "@/lib/server/core/jobs/queue";
import { runWithSchool } from "@/lib/server/core/tenant";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";
import { enqueueFor, jobRow } from "./helpers";

beforeAll(useTestEnv);

let a: string;
let b: string;

beforeEach(async () => {
  await resetTables();
  a = (await createSchool("koshi")).id;
  b = (await createSchool("gandaki")).id;
});

const noop = { type: "NOOP" as const, payload: { steps: 1 } };

describe("enqueueJob", () => {
  it("stamps the current school, or none for platform work", async () => {
    const school = await enqueueFor(a, noop);
    const platform = await enqueueFor(null, noop);
    expect((await jobRow(school.id)).schoolId).toBe(a);
    expect((await jobRow(platform.id)).schoolId).toBeNull();
  });

  it("needs a tenant context", async () => {
    await expect(enqueueJob(db(), noop)).rejects.toThrow("tenant context");
  });

  it("returns the live job for a repeated dedupe key, per school", async () => {
    const first = await enqueueFor(a, { ...noop, dedupeKey: "billing:2083-09" });
    const again = await enqueueFor(a, { ...noop, dedupeKey: "billing:2083-09" });
    const other = await enqueueFor(b, { ...noop, dedupeKey: "billing:2083-09" });
    expect(again).toEqual({ id: first.id, created: false });
    expect(other.created).toBe(true);
  });

  it("a finished job frees its dedupe key", async () => {
    const first = await enqueueFor(a, { ...noop, dedupeKey: "k" });
    await db().$executeRaw`UPDATE "jobs" SET "status" = 'DONE' WHERE "id" = ${first.id}::uuid`;
    expect((await enqueueFor(a, { ...noop, dedupeKey: "k" })).created).toBe(true);
  });

  it("rolls back with the caller's transaction", async () => {
    await expect(
      runWithSchool(a, () =>
        db().$transaction(async (tx) => {
          await enqueueJob(tx, noop);
          throw new Error("change failed");
        }),
      ),
    ).rejects.toThrow("change failed");
    expect(await runWithSchool(a, () => db().job.count())).toBe(0);
  });
});

describe("job status and cancel", () => {
  it("is visible only to its school", async () => {
    const { id } = await enqueueFor(a, noop);
    expect(await runWithSchool(a, () => getJobStatus(id))).toMatchObject({ id, type: "NOOP", status: "QUEUED", attempts: 0 });
    await expect(runWithSchool(b, () => getJobStatus(id))).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(runWithSchool(b, () => cancelJob(id))).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("cancels a queued job once", async () => {
    const { id } = await enqueueFor(a, noop);
    expect(await runWithSchool(a, () => cancelJob(id))).toBe(true);
    expect(await runWithSchool(a, () => cancelJob(id))).toBe(false);
    expect((await jobRow(id)).status).toBe("CANCELLED");
  });
});
