-- CreateEnum
CREATE TYPE "EnrollmentStatus" AS ENUM ('CURRENT', 'PROMOTED', 'REPEATED', 'GRADUATED', 'LEFT');

-- CreateTable
CREATE TABLE "StudentEnrollment" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "sectionId" TEXT,
    "academicYearId" TEXT NOT NULL,
    "termLabel" TEXT,
    "status" "EnrollmentStatus" NOT NULL DEFAULT 'CURRENT',
    "rollNumber" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "promotedFromId" TEXT,
    "promotionBatchId" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentEnrollment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudentEnrollment_schoolId_idx" ON "StudentEnrollment"("schoolId");

-- CreateIndex
CREATE INDEX "StudentEnrollment_schoolId_studentUserId_startedAt_idx" ON "StudentEnrollment"("schoolId", "studentUserId", "startedAt");

-- CreateIndex
CREATE INDEX "StudentEnrollment_schoolId_classId_status_idx" ON "StudentEnrollment"("schoolId", "classId", "status");

-- CreateIndex
CREATE INDEX "StudentEnrollment_schoolId_sectionId_status_idx" ON "StudentEnrollment"("schoolId", "sectionId", "status");

-- CreateIndex
CREATE INDEX "StudentEnrollment_schoolId_batchId_status_idx" ON "StudentEnrollment"("schoolId", "batchId", "status");

-- CreateIndex
CREATE INDEX "StudentEnrollment_schoolId_academicYearId_status_idx" ON "StudentEnrollment"("schoolId", "academicYearId", "status");

-- CreateIndex
CREATE INDEX "StudentEnrollment_schoolId_promotionBatchId_idx" ON "StudentEnrollment"("schoolId", "promotionBatchId");

-- AddForeignKey
ALTER TABLE "StudentEnrollment" ADD CONSTRAINT "StudentEnrollment_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentEnrollment" ADD CONSTRAINT "StudentEnrollment_promotedFromId_fkey" FOREIGN KEY ("promotedFromId") REFERENCES "StudentEnrollment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Enforces at most one CURRENT StudentEnrollment per student per school at
-- the database level (same pattern as AcademicYear_schoolId_isDefault_unique
-- and Course_schoolId_isDefault_unique) — the application will
-- check-then-set in EnrollmentService, which is TOCTOU-racy under
-- concurrent requests; this partial unique index is the real backstop.
-- Prisma's schema DSL has no syntax for a filtered/partial unique index, so
-- this constraint is hand-written and won't appear in schema.prisma itself.
CREATE UNIQUE INDEX "StudentEnrollment_schoolId_studentUserId_current_unique"
ON "StudentEnrollment" ("schoolId", "studentUserId")
WHERE "status" = 'CURRENT';
