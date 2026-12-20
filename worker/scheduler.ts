import "server-only";
import { nepalClock, parseClockTime } from "@sikshyastra/bs-calendar";
import { db, type Tx } from "@/lib/server/core/db";
import { enqueueJob, type EnqueueInput } from "@/lib/server/core/jobs/queue";
import { logger } from "@/lib/server/core/logger";
import { runAsPlatform, runWithSchool } from "@/lib/server/core/tenant";

/**
 * Recurring jobs (design §10). Every tick each schedule computes its current slot ("2026-12-18",
 * "hour-491234"); the first worker to record a slot in `job_schedules` enqueues it, so a slot runs
 * once however many workers tick. A slot missed while no worker ran is enqueued on the next tick.
 */
export interface Schedule {
  name: string;
  /** The slot `now` falls in, or null before the first slot of the day. */
  slot: (now: Date) => string | null;
  /** `platform`: one job; `schools`: one job per active school, so a failing school blocks nobody. */
  scope: "platform" | "schools";
  job: Omit<EnqueueInput, "dedupeKey">;
}

/** A slot every `minutes`, aligned to the epoch. */
export const every = (minutes: number) => (now: Date) => `every-${minutes}-${Math.floor(now.getTime() / (minutes * 60_000))}`;

/** Once a Nepal day, from `HH:MM` NPT on. */
export const dailyAt = (clock: string) => {
  const minute = parseClockTime(clock);
  if (minute === null) throw new Error(`Bad clock time ${clock}`);
  return (now: Date) => {
    const at = nepalClock(now);
    return at.minute >= minute ? at.day : null;
  };
};

export const SCHEDULES: Schedule[] = [
  { name: "idempotency-purge", slot: every(60), scope: "platform", job: { type: "IDEMPOTENCY_PURGE", payload: {} } },
  { name: "files-purge", slot: dailyAt("02:30"), scope: "platform", job: { type: "FILES_PURGE", payload: {} } },
  { name: "auth-purge", slot: dailyAt("02:45"), scope: "platform", job: { type: "AUTH_PURGE", payload: {} } },
];

/** Records the slot; true only for the one caller that moved it forward. */
const takeSlot = async (tx: Tx, name: string, slot: string): Promise<boolean> =>
  (await tx.$executeRaw`
    INSERT INTO "job_schedules" ("name", "last_slot", "updated_at") VALUES (${name}, ${slot}, now())
    ON CONFLICT ("name") DO UPDATE SET "last_slot" = EXCLUDED."last_slot", "updated_at" = now()
    WHERE "job_schedules"."last_slot" <> EXCLUDED."last_slot"`) > 0;

const SCHEDULED_SCHOOL_STATUSES = ["ONBOARDING", "ACTIVE", "GRACE", "READ_ONLY"] as const;

/** Slot and jobs commit together: a failed enqueue leaves the slot free for the next tick. Null if taken. */
const fire = (schedule: Schedule, slot: string): Promise<number | null> =>
  runAsPlatform(() =>
    db().$transaction(async (tx) => {
      if (!(await takeSlot(tx, schedule.name, slot))) return null;
      const input = { ...schedule.job, dedupeKey: `${schedule.name}:${slot}` };
      if (schedule.scope === "platform") {
        await enqueueJob(tx, input);
        return 1;
      }
      const schools = await tx.school.findMany({
        where: { status: { in: [...SCHEDULED_SCHOOL_STATUSES] } },
        select: { id: true },
      });
      for (const { id } of schools) await runWithSchool(id, () => enqueueJob(tx, input));
      return schools.length;
    }),
  );

/** One scheduler pass. Returns the schedules that enqueued. */
export const tickSchedules = async (schedules: Schedule[] = SCHEDULES, now = new Date()): Promise<string[]> => {
  const fired: string[] = [];
  for (const schedule of schedules) {
    const slot = schedule.slot(now);
    if (!slot) continue;
    try {
      const jobs = await fire(schedule, slot);
      if (jobs === null) continue;
      fired.push(schedule.name);
      logger.info({ schedule: schedule.name, slot, jobs }, "scheduler: enqueued");
    } catch (err) {
      logger.error({ err, schedule: schedule.name, slot }, "scheduler: enqueue failed");
    }
  }
  return fired;
};
