-- Course sessions, mid-year policy, installment schedule, credit notes and refunds
ALTER TYPE "BillingCycle" ADD VALUE IF NOT EXISTS 'SEMESTER';
ALTER TYPE "ScholarshipApplyFrom" ADD VALUE IF NOT EXISTS 'UNPAID_ONLY';
CREATE TYPE "MidYearPolicy" AS ENUM ('REMAINING_PERIODIC_FULL', 'REMAINING_PRORATED', 'FULL_SESSION');

ALTER TABLE "School"
  ADD COLUMN "feeDueDays" INTEGER NOT NULL DEFAULT 15,
  ADD COLUMN "creditNotePrefix" TEXT NOT NULL DEFAULT 'CN',
  ADD COLUMN "refundPrefix" TEXT NOT NULL DEFAULT 'RF';

ALTER TABLE "Course"
  ADD COLUMN "defaultBillingCycle" "BillingCycle" NOT NULL DEFAULT 'MONTHLY',
  ADD COLUMN "midYearPolicy" "MidYearPolicy" NOT NULL DEFAULT 'REMAINING_PERIODIC_FULL';

-- CourseBillingCycle becomes CourseSession (dates default to its academic year)
ALTER TABLE "CourseBillingCycle" RENAME TO "CourseSession";
ALTER TABLE "CourseSession" RENAME CONSTRAINT "CourseBillingCycle_pkey" TO "CourseSession_pkey";
ALTER INDEX "CourseBillingCycle_courseId_academicYearId_key" RENAME TO "CourseSession_courseId_academicYearId_key";
ALTER INDEX "CourseBillingCycle_schoolId_idx" RENAME TO "CourseSession_schoolId_idx";
ALTER TABLE "CourseSession" RENAME CONSTRAINT "CourseBillingCycle_schoolId_fkey" TO "CourseSession_schoolId_fkey";
ALTER TABLE "CourseSession" RENAME CONSTRAINT "CourseBillingCycle_courseId_fkey" TO "CourseSession_courseId_fkey";
ALTER TABLE "CourseSession" RENAME CONSTRAINT "CourseBillingCycle_academicYearId_fkey" TO "CourseSession_academicYearId_fkey";

ALTER TABLE "CourseSession"
  ADD COLUMN "startDate" TIMESTAMP(3),
  ADD COLUMN "endDate" TIMESTAMP(3),
  ADD COLUMN "semesters" JSONB;
UPDATE "CourseSession" cs
SET "startDate" = ay."englishStartDate", "endDate" = ay."englishEndDate"
FROM "AcademicYear" ay
WHERE ay."id" = cs."academicYearId";
ALTER TABLE "CourseSession" ALTER COLUMN "startDate" SET NOT NULL, ALTER COLUMN "endDate" SET NOT NULL;

-- A course's default billing system is the one it used most recently.
UPDATE "Course" c
SET "defaultBillingCycle" = latest."cycle"
FROM (
  SELECT DISTINCT ON (cs."courseId") cs."courseId", cs."cycle"
  FROM "CourseSession" cs
  JOIN "AcademicYear" ay ON ay."id" = cs."academicYearId"
  ORDER BY cs."courseId", ay."englishStartDate" DESC
) latest
WHERE latest."courseId" = c."id";

CREATE TABLE "StudentFeeInstallment" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "coverageEnd" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "months" INTEGER NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "grossAmount" DOUBLE PRECISION NOT NULL,
    "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netAmount" DOUBLE PRECISION NOT NULL,
    "lines" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "billedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "StudentFeeInstallment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "StudentFeeInstallment_admissionId_period_key" ON "StudentFeeInstallment"("admissionId", "period");
CREATE INDEX "StudentFeeInstallment_schoolId_idx" ON "StudentFeeInstallment"("schoolId");
CREATE INDEX "StudentFeeInstallment_schoolId_studentUserId_idx" ON "StudentFeeInstallment"("schoolId", "studentUserId");
CREATE INDEX "StudentFeeInstallment_schoolId_status_dueDate_idx" ON "StudentFeeInstallment"("schoolId", "status", "dueDate");
ALTER TABLE "StudentFeeInstallment" ADD CONSTRAINT "StudentFeeInstallment_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StudentFeeInstallment" ADD CONSTRAINT "StudentFeeInstallment_schoolId_admissionId_fkey" FOREIGN KEY ("schoolId", "admissionId") REFERENCES "AccountingAdmission"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CreditNote" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "creditNoteNo" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "lines" JSONB NOT NULL,
    "journalEntryId" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CreditNote_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CreditNote_schoolId_creditNoteNo_key" ON "CreditNote"("schoolId", "creditNoteNo");
CREATE INDEX "CreditNote_schoolId_idx" ON "CreditNote"("schoolId");
CREATE INDEX "CreditNote_schoolId_studentUserId_createdAt_idx" ON "CreditNote"("schoolId", "studentUserId", "createdAt");
ALTER TABLE "CreditNote" ADD CONSTRAINT "CreditNote_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CreditNote" ADD CONSTRAINT "CreditNote_schoolId_admissionId_fkey" FOREIGN KEY ("schoolId", "admissionId") REFERENCES "AccountingAdmission"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "FeeRefund" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "refundNo" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "reference" TEXT,
    "reason" TEXT NOT NULL,
    "ledgerEntryId" TEXT NOT NULL,
    "journalEntryId" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FeeRefund_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "FeeRefund_schoolId_refundNo_key" ON "FeeRefund"("schoolId", "refundNo");
CREATE INDEX "FeeRefund_schoolId_idx" ON "FeeRefund"("schoolId");
CREATE INDEX "FeeRefund_schoolId_studentUserId_createdAt_idx" ON "FeeRefund"("schoolId", "studentUserId", "createdAt");
ALTER TABLE "FeeRefund" ADD CONSTRAINT "FeeRefund_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FeeRefund" ADD CONSTRAINT "FeeRefund_schoolId_admissionId_fkey" FOREIGN KEY ("schoolId", "admissionId") REFERENCES "AccountingAdmission"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- New permissions go wherever voiding collections is already granted.
UPDATE "RolePermission"
SET "permissions" = array_append("permissions", 'accounting:credit_notes:manage')
WHERE 'accounting:collections:void' = ANY("permissions")
  AND NOT ('accounting:credit_notes:manage' = ANY("permissions"));

UPDATE "RolePermission"
SET "permissions" = array_append("permissions", 'accounting:refunds:manage')
WHERE 'accounting:collections:void' = ANY("permissions")
  AND NOT ('accounting:refunds:manage' = ANY("permissions"));
