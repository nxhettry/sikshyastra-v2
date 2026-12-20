/** Job types the worker knows. Add a type here and its handler in `worker/registry.ts` together. */
export const JOB_TYPES = ["NOOP", "IDEMPOTENCY_PURGE", "FILES_PURGE", "AUTH_PURGE"] as const;
export type JobType = (typeof JOB_TYPES)[number];

export const JOB_STATUSES = ["QUEUED", "RUNNING", "DONE", "FAILED", "CANCELLED"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export interface JobProgress {
  done: number;
  total: number;
  message?: string;
}

/** What the UI sees of a job (status pill, progress bar, result link). */
export interface JobStatusView {
  id: string;
  type: string;
  status: JobStatus;
  progress: JobProgress | null;
  result: unknown;
  /** Last failure: final when FAILED, the retry reason while still QUEUED. */
  error: string | null;
  attempts: number;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export const isJobFinished = (status: JobStatus): boolean => status === "DONE" || status === "FAILED" || status === "CANCELLED";
