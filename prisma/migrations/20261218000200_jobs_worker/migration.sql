-- Fencing token for the worker's claim: a worker whose lease ran out cannot finish the job.
ALTER TABLE "jobs" ADD COLUMN "lease_id" UUID;

CREATE TABLE "job_schedules" (
    "name" TEXT NOT NULL,
    "last_slot" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_schedules_pkey" PRIMARY KEY ("name")
);

-- Expired leases are found by the claim query alongside due QUEUED jobs.
CREATE INDEX "jobs_running_lease_idx" ON "jobs" ("lease_expires_at") WHERE "status" = 'RUNNING';
