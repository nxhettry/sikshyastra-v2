import "server-only";
import type { z } from "zod";
import type { Job, Prisma } from "@/lib/generated/prisma/client";
import type { JobProgress, JobType } from "@/lib/shared/jobs";

/** A failure retrying will not fix (bad payload, missing configuration): fails the job at once. */
export class PermanentJobError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PermanentJobError";
  }
}

export interface JobContext<P> {
  job: Job;
  payload: P;
  /** 1 on the first run. */
  attempt: number;
  /** Aborted on timeout, cancellation, lost lease or worker shutdown. Pass it to slow I/O. */
  signal: AbortSignal;
  /** Throttled; the last call before returning is always saved. */
  progress: (progress: JobProgress) => Promise<void>;
}

/**
 * One job type. `run` executes inside the job's tenant context (the school, or platform for jobs
 * without one) and may run more than once: a killed or failed run is retried from the start, so
 * it must be idempotent.
 */
export interface JobHandler<P = unknown> {
  type: JobType;
  payload: z.ZodType<P>;
  run: (ctx: JobContext<P>) => Promise<Prisma.InputJsonValue | void>;
  /** Default 10 minutes. */
  timeoutMs?: number;
}

export type JobRegistry = ReadonlyMap<string, JobHandler>;

/** Erases the payload type so handlers of different types share one registry. */
export const defineJob = <P>(handler: JobHandler<P>): JobHandler => handler as unknown as JobHandler;

export const jobRegistry = (handlers: JobHandler[]): JobRegistry => new Map(handlers.map((h) => [h.type, h]));
