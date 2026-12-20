import "server-only";
import { z } from "zod";
import { purgeAuthHistory } from "@/lib/server/auth/purge";
import { defineJob } from "@/lib/server/core/jobs/types";

/** Daily, platform-wide: old login attempts and long-ended sessions. */
export const authPurgeJob = defineJob({
  type: "AUTH_PURGE",
  payload: z.object({}).strict(),
  run: () => purgeAuthHistory(),
});
