import "server-only";
import type { Job, Prisma } from "@/lib/generated/prisma/client";
import type { JobProgress, JobStatusView, JobType } from "@/lib/shared/jobs";
import { type Db, db, type Tx } from "../db";
import { notFound } from "../errors";
import { currentSchoolId, tenantContext } from "../tenant";

export interface EnqueueInput {
  type: JobType;
  payload: Prisma.InputJsonValue;
  /** While a job with this key is QUEUED or RUNNING, enqueueing again returns it instead. */
  dedupeKey?: string;
  runAfter?: Date;
  maxAttempts?: number;
  requestedBy?: string;
}

/** The school's id, or null for platform work; enqueueing with no context is a bug. */
const jobSchoolId = (): string | null => {
  const context = tenantContext();
  if (!context) throw new Error("enqueueJob needs a tenant context");
  return context.kind === "school" ? context.schoolId : null;
};

/**
 * Queues a job for the current school (or the platform). Call it with the transaction that makes
 * the change the job is for, so a rolled-back change never leaves a job behind.
 */
export const enqueueJob = async (client: Tx | Db, input: EnqueueInput): Promise<{ id: string; created: boolean }> => {
  const schoolId = jobSchoolId();
  // The live-dedupe index spans all schools, so the key carries the school: no cross-school match.
  const dedupeKey = input.dedupeKey ? `${schoolId ?? "platform"}:${input.dedupeKey}` : null;
  const payload = JSON.stringify(input.payload);

  // Raw SQL: ON CONFLICT against the partial unique index, which the model API cannot express.
  const [inserted] = await client.$queryRaw<{ id: string }[]>`
    INSERT INTO "jobs" ("school_id", "type", "payload", "dedupe_key", "run_after", "max_attempts", "requested_by")
    VALUES (${schoolId}::uuid, ${input.type}, ${payload}::jsonb, ${dedupeKey},
            COALESCE(${input.runAfter ?? null}::timestamptz, now()), ${input.maxAttempts ?? 5}, ${input.requestedBy ?? null}::uuid)
    ON CONFLICT ("type", "dedupe_key") WHERE "dedupe_key" IS NOT NULL AND "status" IN ('QUEUED', 'RUNNING')
    DO NOTHING
    RETURNING "id"`;
  if (inserted) return { id: inserted.id, created: true };

  const [live] = await client.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "jobs"
    WHERE "type" = ${input.type} AND "dedupe_key" = ${dedupeKey} AND "status" IN ('QUEUED', 'RUNNING')`;
  if (!live) throw new Error(`Job ${input.type} lost its dedupe race; retry`);
  return { id: live.id, created: false };
};

const toIso = (d: Date | null) => (d ? d.toISOString() : null);

export const jobStatusView = (job: Job): JobStatusView => ({
  id: job.id,
  type: job.type,
  status: job.status,
  progress: (job.progress as JobProgress | null) ?? null,
  result: job.result,
  error: job.error,
  attempts: job.attempts,
  createdAt: job.createdAt.toISOString(),
  startedAt: toIso(job.startedAt),
  finishedAt: toIso(job.finishedAt),
});

/** A job of the current school, for the status hook. */
export const getJobStatus = async (jobId: string): Promise<JobStatusView> => {
  const job = await db().job.findFirst({ where: { schoolId: currentSchoolId(), id: jobId } });
  if (!job) throw notFound("Job not found");
  return jobStatusView(job);
};

/**
 * Stops a job of the current school. A queued job never starts; a running one is aborted at its
 * next lease renewal and its result discarded. Returns false if it had already finished.
 */
export const cancelJob = async (jobId: string): Promise<boolean> => {
  const schoolId = currentSchoolId();
  const { count } = await db().job.updateMany({
    where: { schoolId, id: jobId, status: { in: ["QUEUED", "RUNNING"] } },
    data: { status: "CANCELLED", finishedAt: new Date() },
  });
  if (count === 0 && !(await db().job.findFirst({ where: { schoolId, id: jobId }, select: { id: true } }))) {
    throw notFound("Job not found");
  }
  return count > 0;
};
