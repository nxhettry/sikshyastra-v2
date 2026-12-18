import "server-only";
import { z } from "zod";
import { purgeExpiredIdempotencyKeys } from "@/lib/server/core/idempotency-runner";
import { defineJob } from "@/lib/server/core/jobs/types";

/** Hourly, platform-wide: drops idempotency keys past their 24 h. */
export const idempotencyPurgeJob = defineJob({
  type: "IDEMPOTENCY_PURGE",
  payload: z.object({}).strict(),
  run: async () => ({ deleted: await purgeExpiredIdempotencyKeys() }),
});
