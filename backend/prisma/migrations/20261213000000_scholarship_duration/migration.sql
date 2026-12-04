-- Scholarship duration / apply-from / one-time tracking
CREATE TYPE "ScholarshipDuration" AS ENUM ('FULL_PROGRAM', 'ACADEMIC_YEAR', 'TERM', 'CUSTOM', 'ONE_TIME');
CREATE TYPE "ScholarshipApplyFrom" AS ENUM ('RETROACTIVE', 'NEXT_BILL');
ALTER TYPE "ScholarshipStatus" ADD VALUE IF NOT EXISTS 'CONSUMED';

ALTER TABLE "ScholarshipScheme" ADD COLUMN "defaultDuration" "ScholarshipDuration" NOT NULL DEFAULT 'FULL_PROGRAM';

ALTER TABLE "StudentScholarship"
  ADD COLUMN "durationType" "ScholarshipDuration" NOT NULL DEFAULT 'FULL_PROGRAM',
  ADD COLUMN "academicYearId" TEXT,
  ADD COLUMN "termId" TEXT,
  ADD COLUMN "applyFrom" "ScholarshipApplyFrom" NOT NULL DEFAULT 'RETROACTIVE',
  ADD COLUMN "oneTimePeriod" TEXT,
  ADD COLUMN "appliedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN "consumedAt" TIMESTAMP(3);

-- Existing awards with an end date are custom ranges; others last the whole program.
UPDATE "StudentScholarship" SET "durationType" = 'CUSTOM' WHERE "validUntil" IS NOT NULL;
-- Existing awards must not retro-apply silently.
UPDATE "StudentScholarship" SET "applyFrom" = 'NEXT_BILL';

DROP INDEX IF EXISTS "StudentScholarship_studentId_schemeId_key";
CREATE INDEX "StudentScholarship_studentId_schemeId_idx" ON "StudentScholarship"("studentId", "schemeId");
