-- Per-course billing system and cycle-based scholarship durations
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY');
ALTER TYPE "ScholarshipDuration" ADD VALUE IF NOT EXISTS 'BILLING_CYCLES';

CREATE TABLE "CourseBillingCycle" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "cycle" "BillingCycle" NOT NULL DEFAULT 'MONTHLY',
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourseBillingCycle_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CourseBillingCycle_courseId_academicYearId_key" ON "CourseBillingCycle"("courseId", "academicYearId");
CREATE INDEX "CourseBillingCycle_schoolId_idx" ON "CourseBillingCycle"("schoolId");

ALTER TABLE "CourseBillingCycle" ADD CONSTRAINT "CourseBillingCycle_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CourseBillingCycle" ADD CONSTRAINT "CourseBillingCycle_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CourseBillingCycle" ADD CONSTRAINT "CourseBillingCycle_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;
