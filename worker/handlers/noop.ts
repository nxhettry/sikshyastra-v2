import "server-only";
import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import { defineJob, PermanentJobError } from "@/lib/server/core/jobs/types";

/**
 * NOOP: exercises the runner. Counts `steps` units of fake work `delayMs` apart and touches nothing
 * outside `jobs`. `failTimes` makes the first runs throw; `permanent` fails without retry.
 */
export const noopPayload = z
  .object({
    steps: z.number().int().min(1).max(1000).default(1),
    delayMs: z.number().int().min(0).max(60_000).default(0),
    failTimes: z.number().int().min(0).max(10).default(0),
    permanent: z.boolean().default(false),
  })
  .strict();

export const noopJob = defineJob({
  type: "NOOP",
  payload: noopPayload,
  async run({ payload, attempt, signal, progress }) {
    if (payload.permanent) throw new PermanentJobError("NOOP: planned permanent failure");
    if (attempt <= payload.failTimes) throw new Error(`NOOP: planned failure on attempt ${attempt}`);
    for (let done = 1; done <= payload.steps; done++) {
      if (payload.delayMs) await sleep(payload.delayMs, undefined, { signal });
      signal.throwIfAborted();
      await progress({ done, total: payload.steps });
    }
    return { steps: payload.steps, attempt };
  },
});
