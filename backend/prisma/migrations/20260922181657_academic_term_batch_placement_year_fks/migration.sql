-- AlterTable
ALTER TABLE "AccountingAdmission" ADD COLUMN     "academicYearId" TEXT;

-- AlterTable
ALTER TABLE "AccountingFeeRule" ADD COLUMN     "academicYearId" TEXT;

-- AlterTable
ALTER TABLE "AccountingLedgerEntry" ADD COLUMN     "academicYearId" TEXT;

-- AlterTable
ALTER TABLE "ClassRoutine" ADD COLUMN     "academicYearId" TEXT;

-- AlterTable
ALTER TABLE "ClassTest" ADD COLUMN     "academicYearId" TEXT;

-- AlterTable
ALTER TABLE "Exam" ADD COLUMN     "academicYearId" TEXT;

-- AlterTable
ALTER TABLE "PromotionBatch" ADD COLUMN     "academicYearId" TEXT;

-- AlterTable
ALTER TABLE "Schedule" ADD COLUMN     "academicYearId" TEXT;

-- AlterTable
ALTER TABLE "StudentEnrollment" DROP COLUMN "termLabel",
ADD COLUMN     "exitReason" TEXT,
ADD COLUMN     "joinType" TEXT NOT NULL DEFAULT 'FRESH',
ADD COLUMN     "placementId" TEXT NOT NULL,
ADD COLUMN     "termId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "StudentOptionalSubject" ADD COLUMN     "academicYearId" TEXT;

-- AlterTable
ALTER TABLE "StudentProfile" ADD COLUMN     "academicYearId" TEXT;

-- AlterTable
ALTER TABLE "Syllabus" ADD COLUMN     "academicYearId" TEXT;

-- AlterTable
ALTER TABLE "SymbolNumber" ADD COLUMN     "academicYearId" TEXT;

-- CreateTable
CREATE TABLE "AcademicTerm" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "termType" TEXT NOT NULL DEFAULT 'FULL_YEAR',
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicTerm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BatchPlacement" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "termId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "rolloverRunId" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BatchPlacement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AcademicTerm_schoolId_idx" ON "AcademicTerm"("schoolId");

-- CreateIndex
CREATE INDEX "AcademicTerm_schoolId_academicYearId_sequence_idx" ON "AcademicTerm"("schoolId", "academicYearId", "sequence");

-- CreateIndex
CREATE INDEX "AcademicTerm_schoolId_status_idx" ON "AcademicTerm"("schoolId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicTerm_schoolId_academicYearId_sequence_key" ON "AcademicTerm"("schoolId", "academicYearId", "sequence");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicTerm_schoolId_id_key" ON "AcademicTerm"("schoolId", "id");

-- CreateIndex
CREATE INDEX "BatchPlacement_schoolId_idx" ON "BatchPlacement"("schoolId");

-- CreateIndex
CREATE INDEX "BatchPlacement_schoolId_termId_status_idx" ON "BatchPlacement"("schoolId", "termId", "status");

-- CreateIndex
CREATE INDEX "BatchPlacement_schoolId_classId_status_idx" ON "BatchPlacement"("schoolId", "classId", "status");

-- CreateIndex
CREATE INDEX "BatchPlacement_schoolId_batchId_status_idx" ON "BatchPlacement"("schoolId", "batchId", "status");

-- CreateIndex
CREATE INDEX "BatchPlacement_schoolId_rolloverRunId_idx" ON "BatchPlacement"("schoolId", "rolloverRunId");

-- CreateIndex
CREATE UNIQUE INDEX "BatchPlacement_schoolId_batchId_termId_key" ON "BatchPlacement"("schoolId", "batchId", "termId");

-- CreateIndex
CREATE UNIQUE INDEX "BatchPlacement_schoolId_id_key" ON "BatchPlacement"("schoolId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicYear_schoolId_id_key" ON "AcademicYear"("schoolId", "id");

-- CreateIndex
CREATE INDEX "AccountingAdmission_schoolId_academicYearId_idx" ON "AccountingAdmission"("schoolId", "academicYearId");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_schoolId_academicYearId_idx" ON "AccountingFeeRule"("schoolId", "academicYearId");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_schoolId_academicYearId_idx" ON "AccountingLedgerEntry"("schoolId", "academicYearId");

-- CreateIndex
CREATE UNIQUE INDEX "Batch_schoolId_id_key" ON "Batch"("schoolId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Class_schoolId_id_key" ON "Class"("schoolId", "id");

-- CreateIndex
CREATE INDEX "ClassRoutine_schoolId_academicYearId_idx" ON "ClassRoutine"("schoolId", "academicYearId");

-- CreateIndex
CREATE INDEX "ClassTest_schoolId_academicYearId_idx" ON "ClassTest"("schoolId", "academicYearId");

-- CreateIndex
CREATE INDEX "Exam_schoolId_academicYearId_idx" ON "Exam"("schoolId", "academicYearId");

-- CreateIndex
CREATE INDEX "PromotionBatch_schoolId_academicYearId_idx" ON "PromotionBatch"("schoolId", "academicYearId");

-- CreateIndex
CREATE INDEX "Schedule_schoolId_academicYearId_idx" ON "Schedule"("schoolId", "academicYearId");

-- CreateIndex
CREATE INDEX "StudentEnrollment_schoolId_termId_status_idx" ON "StudentEnrollment"("schoolId", "termId", "status");

-- CreateIndex
CREATE INDEX "StudentEnrollment_schoolId_placementId_status_idx" ON "StudentEnrollment"("schoolId", "placementId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "StudentEnrollment_schoolId_studentUserId_termId_key" ON "StudentEnrollment"("schoolId", "studentUserId", "termId");

-- CreateIndex
CREATE INDEX "StudentOptionalSubject_schoolId_academicYearId_idx" ON "StudentOptionalSubject"("schoolId", "academicYearId");

-- CreateIndex
CREATE INDEX "StudentProfile_schoolId_academicYearId_idx" ON "StudentProfile"("schoolId", "academicYearId");

-- CreateIndex
CREATE INDEX "Syllabus_schoolId_academicYearId_idx" ON "Syllabus"("schoolId", "academicYearId");

-- CreateIndex
CREATE INDEX "SymbolNumber_schoolId_academicYearId_idx" ON "SymbolNumber"("schoolId", "academicYearId");

-- AddForeignKey
ALTER TABLE "StudentProfile" ADD CONSTRAINT "StudentProfile_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentOptionalSubject" ADD CONSTRAINT "StudentOptionalSubject_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Syllabus" ADD CONSTRAINT "Syllabus_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassRoutine" ADD CONSTRAINT "ClassRoutine_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentEnrollment" ADD CONSTRAINT "StudentEnrollment_schoolId_termId_fkey" FOREIGN KEY ("schoolId", "termId") REFERENCES "AcademicTerm"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentEnrollment" ADD CONSTRAINT "StudentEnrollment_schoolId_placementId_fkey" FOREIGN KEY ("schoolId", "placementId") REFERENCES "BatchPlacement"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicTerm" ADD CONSTRAINT "AcademicTerm_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicTerm" ADD CONSTRAINT "AcademicTerm_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchPlacement" ADD CONSTRAINT "BatchPlacement_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchPlacement" ADD CONSTRAINT "BatchPlacement_schoolId_batchId_fkey" FOREIGN KEY ("schoolId", "batchId") REFERENCES "Batch"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchPlacement" ADD CONSTRAINT "BatchPlacement_schoolId_termId_fkey" FOREIGN KEY ("schoolId", "termId") REFERENCES "AcademicTerm"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchPlacement" ADD CONSTRAINT "BatchPlacement_schoolId_classId_fkey" FOREIGN KEY ("schoolId", "classId") REFERENCES "Class"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingFeeRule" ADD CONSTRAINT "AccountingFeeRule_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingAdmission" ADD CONSTRAINT "AccountingAdmission_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingLedgerEntry" ADD CONSTRAINT "AccountingLedgerEntry_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromotionBatch" ADD CONSTRAINT "PromotionBatch_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Exam" ADD CONSTRAINT "Exam_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SymbolNumber" ADD CONSTRAINT "SymbolNumber_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassTest" ADD CONSTRAINT "ClassTest_schoolId_academicYearId_fkey" FOREIGN KEY ("schoolId", "academicYearId") REFERENCES "AcademicYear"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

