import "server-only";
import { setTimeout as sleep } from "node:timers/promises";
import { LEASE_MS, runNextJob } from "@/lib/server/core/jobs/runner";
import type { JobRegistry } from "@/lib/server/core/jobs/types";
import { logger } from "@/lib/server/core/logger";
import { type Schedule, tickSchedules } from "./scheduler";

export interface WorkerOptions {
  registry: JobRegistry;
  schedules: Schedule[];
  concurrency: number;
  /** Idle wait between claims when the queue is empty. */
  pollMs?: number;
  tickMs?: number;
  leaseMs?: number;
  /** How long `stop` lets running jobs finish before aborting them back into the queue. */
  graceMs?: number;
}

export interface Worker {
  /** Resolves once stopped. */
  done: Promise<void>;
  stop: () => Promise<void>;
}

const jittered = (ms: number) => ms * (0.75 + Math.random() * 0.5);

/** `concurrency` claim loops plus the scheduler, in one process. */
export const startWorker = ({
  registry,
  schedules,
  concurrency,
  pollMs = 1_000,
  tickMs = 30_000,
  leaseMs = LEASE_MS,
  graceMs = 25_000,
}: WorkerOptions): Worker => {
  const stopping = new AbortController();
  const shutdown = new AbortController();

  const idle = (ms: number) => sleep(jittered(ms), undefined, { signal: stopping.signal }).catch(() => undefined);

  const loop = async (slot: number) => {
    while (!stopping.signal.aborted) {
      try {
        const ran = await runNextJob(registry, { leaseMs, shutdown: shutdown.signal });
        if (!ran) await idle(pollMs);
      } catch (err) {
        logger.error({ err, slot }, "worker: claim loop error");
        await idle(pollMs * 5);
      }
    }
  };

  const scheduler = async () => {
    while (!stopping.signal.aborted) {
      await tickSchedules(schedules).catch((err: unknown) => logger.error({ err }, "worker: scheduler error"));
      await idle(tickMs);
    }
  };

  logger.info({ concurrency, jobTypes: [...registry.keys()] }, "worker: started");
  const done = Promise.all([scheduler(), ...Array.from({ length: concurrency }, (_, i) => loop(i))]).then(() => undefined);

  const stop = async () => {
    if (stopping.signal.aborted) return done;
    logger.info("worker: stopping");
    stopping.abort();
    const grace = setTimeout(() => shutdown.abort(), graceMs);
    await done;
    clearTimeout(grace);
    logger.info("worker: stopped");
  };

  return { done, stop };
};
