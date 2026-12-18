import "server-only";
import { randomUUID } from "node:crypto";
import type { Job } from "@/lib/generated/prisma/client";
import type { JobProgress, JobStatus } from "@/lib/shared/jobs";
import { db } from "../db";
import { logger } from "../logger";
import { runAsPlatform, runWithSchool } from "../tenant";
import { type JobRegistry, PermanentJobError } from "./types";

/**
 * Job runner (design §10). A worker claims one due job with `FOR UPDATE SKIP LOCKED`, holds a lease
 * it renews while the handler runs, and finishes the job fenced on its `lease_id`: a worker whose
 * lease ran out (killed, paused, partitioned) cannot overwrite the run that replaced it.
 * Every time comparison uses the database clock.
 */

export const LEASE_MS = 60_000;
export const DEFAULT_TIMEOUT_MS = 10 * 60_000;
/** Retry after a failed run: 30 s, 1 min, 2 min… capped at 1 h. */
export const RETRY_BASE_MS = 30_000;
const RETRY_MAX_MS = 60 * 60_000;
const PROGRESS_THROTTLE_MS = 1_000;

export interface RunnerOptions {
  leaseMs?: number;
}

export interface Claim {
  job: Job;
  leaseId: string;
  /** The previous run's lease expired: its worker died mid-run. */
  resumed: boolean;
}

export type RunOutcome = JobStatus | "LEASE_LOST" | "RELEASED";

export const retryDelayMs = (attempt: number): number => Math.min(RETRY_BASE_MS * 2 ** (attempt - 1), RETRY_MAX_MS);

/** Claims the next due job (queued and due, or running with an expired lease). Null when idle. */
export const claimJob = async ({ leaseMs = LEASE_MS }: RunnerOptions = {}): Promise<Claim | null> => {
  const leaseId = randomUUID();
  const [row] = await db().$queryRaw<{ id: string; resumed: boolean }[]>`
    WITH next AS (
      SELECT "id", "status" = 'RUNNING' AS resumed FROM "jobs"
      WHERE ("status" = 'QUEUED' AND "run_after" <= now())
         OR ("status" = 'RUNNING' AND "lease_expires_at" < now())
      ORDER BY "run_after", "created_at"
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    UPDATE "jobs" j SET
      "status" = 'RUNNING',
      "attempts" = j."attempts" + 1,
      "lease_id" = ${leaseId}::uuid,
      "lease_expires_at" = now() + make_interval(secs => ${leaseMs / 1000}),
      "started_at" = COALESCE(j."started_at", now()),
      "error" = CASE WHEN next.resumed THEN 'The worker stopped during the previous run' ELSE j."error" END
    FROM next WHERE j."id" = next."id"
    RETURNING j."id", next.resumed`;
  if (!row) return null;
  const job = await runAsPlatform(() => db().job.findUniqueOrThrow({ where: { id: row.id } }));
  return { job, leaseId, resumed: row.resumed };
};

/** Extends the lease; false once the job was cancelled or another worker took it over. */
const renewLease = async (claim: Claim, leaseMs: number): Promise<boolean> =>
  (await db().$executeRaw`
    UPDATE "jobs" SET "lease_expires_at" = now() + make_interval(secs => ${leaseMs / 1000})
    WHERE "id" = ${claim.job.id}::uuid AND "lease_id" = ${claim.leaseId}::uuid AND "status" = 'RUNNING'`) > 0;

const saveProgress = async (claim: Claim, progress: JobProgress): Promise<void> => {
  await db().$executeRaw`
    UPDATE "jobs" SET "progress" = ${JSON.stringify(progress)}::jsonb
    WHERE "id" = ${claim.job.id}::uuid AND "lease_id" = ${claim.leaseId}::uuid AND "status" = 'RUNNING'`;
};

type Ending =
  | { status: "DONE"; result: unknown }
  | { status: "FAILED"; error: string }
  | { status: "RETRY"; error: string; delayMs: number }
  /** Worker shutdown: back to the queue now, the attempt not counted. */
  | { status: "RELEASE" };

/** Writes the ending if this claim still owns the job. */
const finish = async (claim: Claim, ending: Ending): Promise<boolean> => {
  const fence = { id: claim.job.id, leaseId: claim.leaseId };
  let updated: number;
  switch (ending.status) {
    case "DONE":
      updated = await db().$executeRaw`
        UPDATE "jobs" SET "status" = 'DONE', "result" = ${JSON.stringify(ending.result ?? null)}::jsonb, "error" = NULL,
          "finished_at" = now(), "lease_id" = NULL, "lease_expires_at" = NULL
        WHERE "id" = ${fence.id}::uuid AND "lease_id" = ${fence.leaseId}::uuid AND "status" = 'RUNNING'`;
      break;
    case "FAILED":
      updated = await db().$executeRaw`
        UPDATE "jobs" SET "status" = 'FAILED', "error" = ${ending.error},
          "finished_at" = now(), "lease_id" = NULL, "lease_expires_at" = NULL
        WHERE "id" = ${fence.id}::uuid AND "lease_id" = ${fence.leaseId}::uuid AND "status" = 'RUNNING'`;
      break;
    case "RETRY":
      updated = await db().$executeRaw`
        UPDATE "jobs" SET "status" = 'QUEUED', "error" = ${ending.error},
          "run_after" = now() + make_interval(secs => ${ending.delayMs / 1000}), "lease_id" = NULL, "lease_expires_at" = NULL
        WHERE "id" = ${fence.id}::uuid AND "lease_id" = ${fence.leaseId}::uuid AND "status" = 'RUNNING'`;
      break;
    case "RELEASE":
      updated = await db().$executeRaw`
        UPDATE "jobs" SET "status" = 'QUEUED', "attempts" = GREATEST("attempts" - 1, 0),
          "run_after" = now(), "lease_id" = NULL, "lease_expires_at" = NULL
        WHERE "id" = ${fence.id}::uuid AND "lease_id" = ${fence.leaseId}::uuid AND "status" = 'RUNNING'`;
      break;
  }
  return updated > 0;
};

const messageOf = (err: unknown) => (err instanceof Error ? err.message : String(err)).slice(0, 2000);

const failureEnding = (job: Job, err: unknown): Ending => {
  const error = messageOf(err);
  if (err instanceof PermanentJobError || job.attempts >= job.maxAttempts) return { status: "FAILED", error };
  return { status: "RETRY", error, delayMs: retryDelayMs(job.attempts) };
};

/** Why the run's signal was aborted; decides the ending. */
type StopReason = "timeout" | "lease" | "shutdown";

/**
 * Runs a claimed job to its ending. Never throws for the job's own failure; that is recorded on
 * the job. `shutdown` aborts the handler and puts the job back in the queue.
 */
export const runClaimed = async (
  claim: Claim,
  registry: JobRegistry,
  { leaseMs = LEASE_MS, shutdown }: RunnerOptions & { shutdown?: AbortSignal } = {},
): Promise<RunOutcome> => {
  const { job } = claim;
  const log = logger.child({ jobId: job.id, type: job.type, attempt: job.attempts, schoolId: job.schoolId });
  if (claim.resumed) log.warn("job: resuming after the previous run's lease expired");

  const settle = async (ending: Ending): Promise<RunOutcome> => {
    if (!(await finish(claim, ending))) {
      log.warn("job: lease lost or cancelled, result discarded");
      return "LEASE_LOST";
    }
    log.info({ status: ending.status }, "job: finished run");
    return ending.status === "RETRY" ? "QUEUED" : ending.status === "RELEASE" ? "RELEASED" : ending.status;
  };

  if (job.attempts > job.maxAttempts) {
    return settle({ status: "FAILED", error: `Gave up after ${job.maxAttempts} attempts. Last error: ${job.error ?? "unknown"}` });
  }
  const handler = registry.get(job.type);
  if (!handler) return settle({ status: "FAILED", error: `No handler for job type ${job.type}` });
  const payload = handler.payload.safeParse(job.payload);
  if (!payload.success) return settle({ status: "FAILED", error: "Invalid job payload" });

  const controller = new AbortController();
  let stopReason: StopReason | undefined;
  const stop = (reason: StopReason) => {
    stopReason ??= reason;
    controller.abort(new Error(`Job stopped: ${reason}`));
  };
  const onShutdown = () => stop("shutdown");
  shutdown?.addEventListener("abort", onShutdown, { once: true });
  if (shutdown?.aborted) stop("shutdown");
  const timeout = setTimeout(() => stop("timeout"), handler.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const heartbeat = setInterval(() => {
    renewLease(claim, leaseMs)
      .then((owned) => owned || stop("lease"))
      .catch((err: unknown) => log.warn({ err }, "job: lease renewal failed"));
  }, leaseMs / 3);

  let lastProgressAt = 0;
  const progress = async (p: JobProgress) => {
    const now = Date.now();
    if (now - lastProgressAt < PROGRESS_THROTTLE_MS && p.done < p.total) return;
    lastProgressAt = now;
    await saveProgress(claim, p);
  };

  let ending: Ending;
  try {
    const context = { job, payload: payload.data, attempt: job.attempts, signal: controller.signal, progress };
    const run = () => handler.run(context);
    const result = await (job.schoolId ? runWithSchool(job.schoolId, run) : runAsPlatform(run));
    ending = stopReason ? failureEnding(job, new Error(`Job stopped: ${stopReason}`)) : { status: "DONE", result };
  } catch (err) {
    if (stopReason !== "timeout" && stopReason !== "lease") log.warn({ err }, "job: run failed");
    ending = failureEnding(job, stopReason === "timeout" ? new Error("The job took too long and was stopped") : err);
  } finally {
    clearTimeout(timeout);
    clearInterval(heartbeat);
    shutdown?.removeEventListener("abort", onShutdown);
  }
  if (stopReason === "shutdown") ending = { status: "RELEASE" };
  return settle(ending);
};

/** Claims and runs one job. Null when nothing was due. */
export const runNextJob = async (
  registry: JobRegistry,
  options: RunnerOptions & { shutdown?: AbortSignal } = {},
): Promise<{ jobId: string; outcome: RunOutcome } | null> => {
  const claim = await claimJob(options);
  if (!claim) return null;
  return { jobId: claim.job.id, outcome: await runClaimed(claim, registry, options) };
};
