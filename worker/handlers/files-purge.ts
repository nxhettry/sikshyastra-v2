import "server-only";
import { z } from "zod";
import { db } from "@/lib/server/core/db";
import { isForeignKeyViolation } from "@/lib/server/core/db-errors";
import { defineJob } from "@/lib/server/core/jobs/types";
import { logger } from "@/lib/server/core/logger";
import { storage } from "@/lib/server/core/storage";

export const FILE_RETENTION_DAYS = 30;
const BATCH = 200;

/**
 * Daily, platform-wide: removes files soft-deleted more than 30 days ago. The row goes first, so
 * a file still referenced somewhere (the FK refuses) keeps its object. A failed object removal is
 * logged and leaves an unreferenced object behind, never a row pointing at nothing.
 */
export const filesPurgeJob = defineJob({
  type: "FILES_PURGE",
  payload: z.object({}).strict(),
  async run({ signal, progress }) {
    const cutoff = new Date(Date.now() - FILE_RETENTION_DAYS * 24 * 60 * 60_000);
    const due = await db().file.findMany({
      where: { deletedAt: { lt: cutoff } },
      select: { id: true, objectKey: true },
      orderBy: { deletedAt: "asc" },
      take: BATCH,
    });
    const removed: string[] = [];
    let kept = 0;
    for (const file of due) {
      signal.throwIfAborted();
      try {
        await db().file.delete({ where: { id: file.id } });
        removed.push(file.objectKey);
      } catch (err) {
        if (!isForeignKeyViolation(err)) throw err;
        kept += 1;
      }
    }
    try {
      await storage().remove(removed);
    } catch (err) {
      logger.warn({ err, count: removed.length }, "files purge: object removal failed");
    }
    await progress({ done: due.length, total: due.length });
    return { removed: removed.length, kept, more: due.length === BATCH };
  },
});
