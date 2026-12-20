import "server-only";
import { jobRegistry } from "@/lib/server/core/jobs/types";
import { authPurgeJob } from "./handlers/auth-purge";
import { filesPurgeJob } from "./handlers/files-purge";
import { idempotencyPurgeJob } from "./handlers/idempotency-purge";
import { noopJob } from "./handlers/noop";

/** Every job type the worker runs (keep in step with JOB_TYPES). */
export const registry = jobRegistry([noopJob, idempotencyPurgeJob, filesPurgeJob, authPurgeJob]);
