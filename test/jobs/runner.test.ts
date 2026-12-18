import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import type { Prisma } from "@/lib/generated/prisma/client";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { cancelJob } from "@/lib/server/core/jobs/queue";
import { claimJob, RETRY_BASE_MS, runClaimed, runNextJob } from "@/lib/server/core/jobs/runner";
import { defineJob, jobRegistry } from "@/lib/server/core/jobs/types";
import { currentSchoolId, runWithSchool, tenantContext } from "@/lib/server/core/tenant";
import { registry as workerRegistry } from "@/worker/registry";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";
import { enqueueFor, jobRow, makeDue } from "./helpers";

beforeAll(useTestEnv);

let a: string;

beforeEach(async () => {
  await resetTables();
  a = (await createSchool("koshi")).id;
});

const seen: unknown[] = [];
const contextJob = defineJob({
  type: "IDEMPOTENCY_PURGE",
  payload: z.object({}),
  run: async () => {
    seen.push(tenantContext()?.kind === "school" ? currentSchoolId() : "platform");
  },
});
const slowJob = defineJob({
  type: "FILES_PURGE",
  payload: z.object({}),
  timeoutMs: 150,
  run: ({ signal }) => sleep(5_000, undefined, { signal }),
});
const registry = jobRegistry([...workerRegistry.values()].filter((h) => h.type === "NOOP").concat(contextJob, slowJob));

const noop = (payload: Prisma.InputJsonObject = {}, extra = {}) => ({ type: "NOOP" as const, payload, ...extra });

describe("runner", () => {
  it("runs a job to DONE with its result and progress", async () => {
    const { id } = await enqueueFor(a, noop({ steps: 3 }));
    expect(await runNextJob(registry)).toEqual({ jobId: id, outcome: "DONE" });
    expect(await jobRow(id)).toMatchObject({
      status: "DONE",
      attempts: 1,
      result: { steps: 3, attempt: 1 },
      progress: { done: 3, total: 3 },
      leaseId: null,
    });
    expect(await runNextJob(registry)).toBeNull();
  });

  it("runs the handler in the job's tenant context", async () => {
    seen.length = 0;
    await enqueueFor(a, { type: "IDEMPOTENCY_PURGE", payload: {} });
    await enqueueFor(null, { type: "IDEMPOTENCY_PURGE", payload: {} });
    await runNextJob(registry);
    await runNextJob(registry);
    expect(seen).toEqual([a, "platform"]);
  });

  it("retries a failed run with backoff, then succeeds", async () => {
    const { id } = await enqueueFor(a, noop({ failTimes: 2 }));
    const before = Date.now();
    expect((await runNextJob(registry))?.outcome).toBe("QUEUED");
    const failed = await jobRow(id);
    expect(failed).toMatchObject({ status: "QUEUED", attempts: 1, error: "NOOP: planned failure on attempt 1" });
    expect(failed.runAfter.getTime()).toBeGreaterThanOrEqual(before + RETRY_BASE_MS - 1_000);
    expect(await runNextJob(registry)).toBeNull();

    await makeDue(id);
    expect((await runNextJob(registry))?.outcome).toBe("QUEUED");
    await makeDue(id);
    expect((await runNextJob(registry))?.outcome).toBe("DONE");
    expect(await jobRow(id)).toMatchObject({ attempts: 3, error: null });
  });

  it("fails after max attempts", async () => {
    const { id } = await enqueueFor(a, noop({ failTimes: 5 }, { maxAttempts: 2 }));
    await runNextJob(registry);
    await makeDue(id);
    expect((await runNextJob(registry))?.outcome).toBe("FAILED");
    expect(await jobRow(id)).toMatchObject({ status: "FAILED", attempts: 2, error: "NOOP: planned failure on attempt 2" });
  });

  it("fails at once on a permanent error, an unknown type or a bad payload", async () => {
    const permanent = await enqueueFor(a, noop({ permanent: true }));
    const bad = await enqueueFor(a, noop({ steps: "many" }));
    await runNextJob(registry);
    await runNextJob(registry);
    const unknown = await enqueueFor(a, { type: "NOOP", payload: {} });
    await runNextJob(jobRegistry([]));
    expect((await jobRow(permanent.id)).error).toBe("NOOP: planned permanent failure");
    expect((await jobRow(bad.id)).error).toBe("Invalid job payload");
    expect((await jobRow(unknown.id)).error).toBe("No handler for job type NOOP");
  });

  it("stops a job that runs past its timeout and retries it", async () => {
    const { id } = await enqueueFor(a, { type: "FILES_PURGE", payload: {} });
    expect((await runNextJob(registry))?.outcome).toBe("QUEUED");
    expect((await jobRow(id)).error).toBe("The job took too long and was stopped");
  });

  it("parallel claimers never take the same job", async () => {
    for (let i = 0; i < 8; i++) await enqueueFor(a, noop());
    const claims = await Promise.all(Array.from({ length: 12 }, () => claimJob()));
    const ids = claims.flatMap((c) => (c ? [c.job.id] : []));
    expect(ids).toHaveLength(8);
    expect(new Set(ids).size).toBe(8);
  });

  it("renews the lease while a long job runs", async () => {
    const { id } = await enqueueFor(a, noop({ steps: 5, delayMs: 200 }));
    // Lease 300 ms, job ~1 s: without renewal another claimer would take it over.
    const running = runNextJob(registry, { leaseMs: 300 });
    await sleep(600);
    expect(await claimJob()).toBeNull();
    expect((await running)?.outcome).toBe("DONE");
    expect((await jobRow(id)).attempts).toBe(1);
  });

  it("a cancelled running job is aborted and its result discarded", async () => {
    const { id } = await enqueueFor(a, noop({ steps: 20, delayMs: 50 }));
    const running = runNextJob(registry, { leaseMs: 300 });
    await sleep(150);
    await runWithSchool(a, () => cancelJob(id));
    expect((await running)?.outcome).toBe("LEASE_LOST");
    expect((await jobRow(id)).status).toBe("CANCELLED");
  });

  it("shutdown puts a running job back in the queue without counting the attempt", async () => {
    const { id } = await enqueueFor(a, noop({ steps: 20, delayMs: 50 }));
    const shutdown = new AbortController();
    const running = runNextJob(registry, { shutdown: shutdown.signal });
    await sleep(120);
    shutdown.abort();
    expect((await running)?.outcome).toBe("RELEASED");
    expect(await jobRow(id)).toMatchObject({ status: "QUEUED", attempts: 0, leaseId: null });
  });
});

describe("a worker killed mid-job", () => {
  it("the job is taken over once its lease expires, and the dead run cannot finish it", async () => {
    const { id } = await enqueueFor(a, noop({ steps: 2 }));
    const dead = await claimJob();
    expect(dead?.job.id).toBe(id);

    await makeDue(id);
    const takeover = await claimJob();
    expect(takeover).toMatchObject({ resumed: true, job: { id, attempts: 2, error: "The worker stopped during the previous run" } });

    // The first worker wakes up (it was paused, not dead) and finishes: fenced out.
    expect(await runClaimed(dead!, registry)).toBe("LEASE_LOST");
    expect(await runClaimed(takeover!, registry)).toBe("DONE");
    expect(await jobRow(id)).toMatchObject({ status: "DONE", attempts: 2, error: null });
  });

  it("a job whose worker keeps dying fails after max attempts", async () => {
    const { id } = await enqueueFor(a, noop({}, { maxAttempts: 2 }));
    await claimJob();
    await makeDue(id);
    await claimJob();
    await makeDue(id);
    expect((await runNextJob(registry))?.outcome).toBe("FAILED");
    expect((await jobRow(id)).error).toMatch(/^Gave up after 2 attempts/);
  });
});
