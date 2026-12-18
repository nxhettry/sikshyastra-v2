import "server-only";
import { db } from "@/lib/server/core/db";
import { env } from "@/lib/server/core/env";
import { logger } from "@/lib/server/core/logger";
import { registry } from "./registry";
import { SCHEDULES } from "./scheduler";
import { startWorker } from "./worker";

const worker = startWorker({ registry, schedules: SCHEDULES, concurrency: env().JOB_CONCURRENCY });

const shutdown = (signal: string) => {
  logger.info({ signal }, "worker: signal received");
  void worker
    .stop()
    .then(() => db().$disconnect())
    .finally(() => process.exit(0));
};
process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));
