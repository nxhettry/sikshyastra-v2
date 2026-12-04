-- AlterTable
ALTER TABLE "AccountingFeeRule" ADD COLUMN     "fiscalYearId" TEXT;

-- AlterTable
ALTER TABLE "AccountingLedgerEntry" ADD COLUMN     "fiscalYearId" TEXT;

-- AlterTable
ALTER TABLE "AccountingReceipt" ADD COLUMN     "fiscalYearId" TEXT;

-- AlterTable
ALTER TABLE "Batch" ADD COLUMN     "courseId" TEXT;

-- AlterTable
ALTER TABLE "Class" ADD COLUMN     "courseId" TEXT,
ADD COLUMN     "levelNumber" INTEGER;

-- AlterTable
ALTER TABLE "JournalEntry" ADD COLUMN     "fiscalYearId" TEXT;

-- AlterTable
ALTER TABLE "MonthlyBillingRun" ADD COLUMN     "fiscalYearId" TEXT;

-- CreateTable
CREATE TABLE "FiscalYear" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'upcoming',
    "closedAt" TIMESTAMP(3),
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FiscalYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Course" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "totalLevels" INTEGER NOT NULL,
    "levelUnit" TEXT NOT NULL DEFAULT 'year',
    "promotionCadence" TEXT NOT NULL DEFAULT 'annual',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClassHistory" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "fromClassId" TEXT,
    "toClassId" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "changedBy" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "promotionBatchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClassHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FiscalYear_schoolId_idx" ON "FiscalYear"("schoolId");

-- CreateIndex
CREATE INDEX "FiscalYear_schoolId_status_isCurrent_idx" ON "FiscalYear"("schoolId", "status", "isCurrent");

-- CreateIndex
CREATE INDEX "FiscalYear_schoolId_startDate_endDate_idx" ON "FiscalYear"("schoolId", "startDate", "endDate");

-- CreateIndex
CREATE UNIQUE INDEX "FiscalYear_schoolId_title_key" ON "FiscalYear"("schoolId", "title");

-- CreateIndex
CREATE INDEX "Course_schoolId_idx" ON "Course"("schoolId");

-- CreateIndex
CREATE INDEX "Course_schoolId_isDefault_idx" ON "Course"("schoolId", "isDefault");

-- CreateIndex
CREATE UNIQUE INDEX "Course_schoolId_title_key" ON "Course"("schoolId", "title");

-- CreateIndex
CREATE INDEX "ClassHistory_schoolId_idx" ON "ClassHistory"("schoolId");

-- CreateIndex
CREATE INDEX "ClassHistory_schoolId_studentUserId_changedAt_idx" ON "ClassHistory"("schoolId", "studentUserId", "changedAt");

-- CreateIndex
CREATE INDEX "ClassHistory_schoolId_toClassId_idx" ON "ClassHistory"("schoolId", "toClassId");

-- CreateIndex
CREATE INDEX "ClassHistory_schoolId_promotionBatchId_idx" ON "ClassHistory"("schoolId", "promotionBatchId");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_schoolId_fiscalYearId_isActive_idx" ON "AccountingFeeRule"("schoolId", "fiscalYearId", "isActive");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_schoolId_fiscalYearId_entryDate_idx" ON "AccountingLedgerEntry"("schoolId", "fiscalYearId", "entryDate");

-- CreateIndex
CREATE INDEX "AccountingReceipt_schoolId_fiscalYearId_paymentDate_idx" ON "AccountingReceipt"("schoolId", "fiscalYearId", "paymentDate");

-- CreateIndex
CREATE INDEX "Batch_schoolId_courseId_isActive_idx" ON "Batch"("schoolId", "courseId", "isActive");

-- CreateIndex
CREATE INDEX "Class_schoolId_courseId_levelNumber_idx" ON "Class"("schoolId", "courseId", "levelNumber");

-- CreateIndex
CREATE INDEX "JournalEntry_schoolId_fiscalYearId_date_idx" ON "JournalEntry"("schoolId", "fiscalYearId", "date");

-- CreateIndex
CREATE INDEX "MonthlyBillingRun_schoolId_fiscalYearId_billingMonth_idx" ON "MonthlyBillingRun"("schoolId", "fiscalYearId", "billingMonth");

-- AddForeignKey
ALTER TABLE "Class" ADD CONSTRAINT "Class_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FiscalYear" ADD CONSTRAINT "FiscalYear_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Course" ADD CONSTRAINT "Course_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassHistory" ADD CONSTRAINT "ClassHistory_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingFeeRule" ADD CONSTRAINT "AccountingFeeRule_fiscalYearId_fkey" FOREIGN KEY ("fiscalYearId") REFERENCES "FiscalYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingLedgerEntry" ADD CONSTRAINT "AccountingLedgerEntry_fiscalYearId_fkey" FOREIGN KEY ("fiscalYearId") REFERENCES "FiscalYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyBillingRun" ADD CONSTRAINT "MonthlyBillingRun_fiscalYearId_fkey" FOREIGN KEY ("fiscalYearId") REFERENCES "FiscalYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingReceipt" ADD CONSTRAINT "AccountingReceipt_fiscalYearId_fkey" FOREIGN KEY ("fiscalYearId") REFERENCES "FiscalYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_fiscalYearId_fkey" FOREIGN KEY ("fiscalYearId") REFERENCES "FiscalYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Enforces at most one current FiscalYear per school at the database level,
-- same pattern and same reason as AcademicYear_schoolId_isDefault_unique
-- (20260907172941_academic_year_single_default_per_school): Prisma's schema
-- DSL has no syntax for a filtered/partial unique index, so this is
-- hand-written and won't appear in schema.prisma, but is still tracked and
-- reproduced by this migration.
CREATE UNIQUE INDEX "FiscalYear_schoolId_isCurrent_unique"
ON "FiscalYear" ("schoolId")
WHERE "isCurrent" = true;

-- Same pattern again, for Course.isDefault (at most one default Course per
-- school).
CREATE UNIQUE INDEX "Course_schoolId_isDefault_unique"
ON "Course" ("schoolId")
WHERE "isDefault" = true;
