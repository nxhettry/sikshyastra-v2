import { db } from "@/lib/server/core/db";
import { enqueueJob, type EnqueueInput } from "@/lib/server/core/jobs/queue";
import { runAsPlatform, runWithSchool } from "@/lib/server/core/tenant";

export const enqueueFor = (schoolId: string | null, input: EnqueueInput) =>
  schoolId ? runWithSchool(schoolId, () => enqueueJob(db(), input)) : runAsPlatform(() => enqueueJob(db(), input));

export const jobRow = (id: string) => runAsPlatform(() => db().job.findUniqueOrThrow({ where: { id } }));

/** Makes a queued retry due now, or a running job's lease look expired (as if its worker died). */
export const makeDue = (id: string) =>
  db().$executeRaw`UPDATE "jobs" SET "run_after" = now() - interval '1 second',
    "lease_expires_at" = CASE WHEN "status" = 'RUNNING' THEN now() - interval '1 second' ELSE "lease_expires_at" END
    WHERE "id" = ${id}::uuid`;
