-- DropIndex
DROP INDEX "AcademicYear_title_key";

-- DropIndex
DROP INDEX "Account_code_key";

-- DropIndex
DROP INDEX "Account_name_key";

-- DropIndex
DROP INDEX "AccountingAdmission_admissionNo_key";

-- DropIndex
DROP INDEX "AccountingReceipt_receiptNo_key";

-- DropIndex
DROP INDEX "AttendanceLog_biometricId_timestamp_key";

-- DropIndex
DROP INDEX "Batch_academicYearId_name_key";

-- DropIndex
DROP INDEX "InventoryItem_code_key";

-- DropIndex
DROP INDEX "JournalEntry_voucherNumber_key";

-- DropIndex
DROP INDEX "LibraryBook_isbn_key";

-- DropIndex
DROP INDEX "LibraryBookCopy_barcode_key";

-- DropIndex
DROP INDEX "LibraryCategory_name_key";

-- DropIndex
DROP INDEX "LibraryCategory_slug_key";

-- DropIndex
DROP INDEX "MonthlyBillingRun_admissionId_billingMonth_key";

-- DropIndex
DROP INDEX "RolePermission_role_key";

-- DropIndex
DROP INDEX "StudentProfile_admissionNumber_key";

-- DropIndex
DROP INDEX "Subject_code_classId_key";

-- DropIndex
DROP INDEX "TransportLocation_name_key";

-- DropIndex
DROP INDEX "TransportRoute_code_key";

-- DropIndex
DROP INDEX "TransportVehicle_registrationNo_key";

-- DropIndex
DROP INDEX "User_biometricId_key";

-- DropIndex
DROP INDEX "User_email_key";

-- DropIndex
DROP INDEX "User_phone_key";

-- DropIndex
DROP INDEX "User_username_key";

-- AlterTable
ALTER TABLE "AcademicYear" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Account" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "AccountingAdmission" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "AccountingFeeRule" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "AccountingLedgerEntry" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "AccountingPaymentAllocation" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "AccountingReceipt" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "AnonymousMessage" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "AnonymousMessageReply" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "AttendanceLog" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Batch" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Class" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Exam" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "ExamAuditLog" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "ExamResult" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "ExamResultAssignment" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "ExamSchedule" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "ExamVersion" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "GuardianProfile" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Homework" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "InventoryItem" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "InventoryMovement" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "JournalEntry" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "JournalLine" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "LibraryBook" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "LibraryBookCopy" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "LibraryCategory" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "LibrarySettings" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "LibraryTransaction" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Logbook" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "MonthlyBillingRun" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Notice" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "PromotionBatch" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "RolePermission" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Schedule" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "ScholarshipScheme" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "StudentDocument" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "StudentGuardianLink" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "StudentOptionalSubject" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "StudentProfile" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "StudentScholarship" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "StudentTimelineEntry" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Subject" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Syllabus" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "TransportLocation" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "TransportRoute" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "TransportRouteFare" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "TransportRouteStop" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "TransportStaff" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "TransportStaffAssignment" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "TransportSubscription" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "TransportVehicle" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "schoolId" TEXT NOT NULL;

-- DropTable
DROP TABLE "SchoolProfile";

-- CreateTable
CREATE TABLE "School" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "schoolName" TEXT NOT NULL DEFAULT 'Your School Name',
    "address" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "pan" TEXT NOT NULL DEFAULT '',
    "registrationNo" TEXT NOT NULL DEFAULT '',
    "logoUrl" TEXT NOT NULL DEFAULT '',
    "receiptPrefix" TEXT NOT NULL DEFAULT 'RCT',
    "receiptFooter" TEXT NOT NULL DEFAULT 'Thank you for your payment.',
    "gradingScale" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformAdmin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullname" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformAdmin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "School_slug_key" ON "School"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "PlatformAdmin_email_key" ON "PlatformAdmin"("email");

-- CreateIndex
CREATE INDEX "AcademicYear_schoolId_idx" ON "AcademicYear"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicYear_schoolId_title_key" ON "AcademicYear"("schoolId", "title");

-- CreateIndex
CREATE INDEX "Account_schoolId_idx" ON "Account"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "Account_schoolId_name_key" ON "Account"("schoolId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Account_schoolId_code_key" ON "Account"("schoolId", "code");

-- CreateIndex
CREATE INDEX "AccountingAdmission_schoolId_idx" ON "AccountingAdmission"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "AccountingAdmission_schoolId_admissionNo_key" ON "AccountingAdmission"("schoolId", "admissionNo");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_schoolId_idx" ON "AccountingFeeRule"("schoolId");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_schoolId_idx" ON "AccountingLedgerEntry"("schoolId");

-- CreateIndex
CREATE INDEX "AccountingPaymentAllocation_schoolId_idx" ON "AccountingPaymentAllocation"("schoolId");

-- CreateIndex
CREATE INDEX "AccountingReceipt_schoolId_idx" ON "AccountingReceipt"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "AccountingReceipt_schoolId_receiptNo_key" ON "AccountingReceipt"("schoolId", "receiptNo");

-- CreateIndex
CREATE INDEX "AnonymousMessage_schoolId_idx" ON "AnonymousMessage"("schoolId");

-- CreateIndex
CREATE INDEX "AnonymousMessageReply_schoolId_idx" ON "AnonymousMessageReply"("schoolId");

-- CreateIndex
CREATE INDEX "AttendanceLog_schoolId_idx" ON "AttendanceLog"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceLog_schoolId_biometricId_timestamp_key" ON "AttendanceLog"("schoolId", "biometricId", "timestamp");

-- CreateIndex
CREATE INDEX "Batch_schoolId_idx" ON "Batch"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "Batch_schoolId_academicYearId_name_key" ON "Batch"("schoolId", "academicYearId", "name");

-- CreateIndex
CREATE INDEX "Class_schoolId_idx" ON "Class"("schoolId");

-- CreateIndex
CREATE INDEX "Exam_schoolId_idx" ON "Exam"("schoolId");

-- CreateIndex
CREATE INDEX "ExamAuditLog_schoolId_idx" ON "ExamAuditLog"("schoolId");

-- CreateIndex
CREATE INDEX "ExamResult_schoolId_idx" ON "ExamResult"("schoolId");

-- CreateIndex
CREATE INDEX "ExamResultAssignment_schoolId_idx" ON "ExamResultAssignment"("schoolId");

-- CreateIndex
CREATE INDEX "ExamSchedule_schoolId_idx" ON "ExamSchedule"("schoolId");

-- CreateIndex
CREATE INDEX "ExamVersion_schoolId_idx" ON "ExamVersion"("schoolId");

-- CreateIndex
CREATE INDEX "GuardianProfile_schoolId_idx" ON "GuardianProfile"("schoolId");

-- CreateIndex
CREATE INDEX "Homework_schoolId_idx" ON "Homework"("schoolId");

-- CreateIndex
CREATE INDEX "InventoryItem_schoolId_idx" ON "InventoryItem"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryItem_schoolId_code_key" ON "InventoryItem"("schoolId", "code");

-- CreateIndex
CREATE INDEX "InventoryMovement_schoolId_idx" ON "InventoryMovement"("schoolId");

-- CreateIndex
CREATE INDEX "JournalEntry_schoolId_idx" ON "JournalEntry"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_schoolId_voucherNumber_key" ON "JournalEntry"("schoolId", "voucherNumber");

-- CreateIndex
CREATE INDEX "JournalLine_schoolId_idx" ON "JournalLine"("schoolId");

-- CreateIndex
CREATE INDEX "LibraryBook_schoolId_idx" ON "LibraryBook"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "LibraryBook_schoolId_isbn_key" ON "LibraryBook"("schoolId", "isbn");

-- CreateIndex
CREATE INDEX "LibraryBookCopy_schoolId_idx" ON "LibraryBookCopy"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "LibraryBookCopy_schoolId_barcode_key" ON "LibraryBookCopy"("schoolId", "barcode");

-- CreateIndex
CREATE INDEX "LibraryCategory_schoolId_idx" ON "LibraryCategory"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "LibraryCategory_schoolId_name_key" ON "LibraryCategory"("schoolId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "LibraryCategory_schoolId_slug_key" ON "LibraryCategory"("schoolId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "LibrarySettings_schoolId_key" ON "LibrarySettings"("schoolId");

-- CreateIndex
CREATE INDEX "LibraryTransaction_schoolId_idx" ON "LibraryTransaction"("schoolId");

-- CreateIndex
CREATE INDEX "Logbook_schoolId_idx" ON "Logbook"("schoolId");

-- CreateIndex
CREATE INDEX "MonthlyBillingRun_schoolId_idx" ON "MonthlyBillingRun"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyBillingRun_schoolId_admissionId_billingMonth_key" ON "MonthlyBillingRun"("schoolId", "admissionId", "billingMonth");

-- CreateIndex
CREATE INDEX "Notice_schoolId_idx" ON "Notice"("schoolId");

-- CreateIndex
CREATE INDEX "PromotionBatch_schoolId_idx" ON "PromotionBatch"("schoolId");

-- CreateIndex
CREATE INDEX "RolePermission_schoolId_idx" ON "RolePermission"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "RolePermission_schoolId_role_key" ON "RolePermission"("schoolId", "role");

-- CreateIndex
CREATE INDEX "Schedule_schoolId_idx" ON "Schedule"("schoolId");

-- CreateIndex
CREATE INDEX "ScholarshipScheme_schoolId_idx" ON "ScholarshipScheme"("schoolId");

-- CreateIndex
CREATE INDEX "StudentDocument_schoolId_idx" ON "StudentDocument"("schoolId");

-- CreateIndex
CREATE INDEX "StudentGuardianLink_schoolId_idx" ON "StudentGuardianLink"("schoolId");

-- CreateIndex
CREATE INDEX "StudentOptionalSubject_schoolId_idx" ON "StudentOptionalSubject"("schoolId");

-- CreateIndex
CREATE INDEX "StudentProfile_schoolId_idx" ON "StudentProfile"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "StudentProfile_schoolId_admissionNumber_key" ON "StudentProfile"("schoolId", "admissionNumber");

-- CreateIndex
CREATE INDEX "StudentScholarship_schoolId_idx" ON "StudentScholarship"("schoolId");

-- CreateIndex
CREATE INDEX "StudentTimelineEntry_schoolId_idx" ON "StudentTimelineEntry"("schoolId");

-- CreateIndex
CREATE INDEX "Subject_schoolId_idx" ON "Subject"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "Subject_schoolId_code_classId_key" ON "Subject"("schoolId", "code", "classId");

-- CreateIndex
CREATE INDEX "Syllabus_schoolId_idx" ON "Syllabus"("schoolId");

-- CreateIndex
CREATE INDEX "TransportLocation_schoolId_idx" ON "TransportLocation"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "TransportLocation_schoolId_name_key" ON "TransportLocation"("schoolId", "name");

-- CreateIndex
CREATE INDEX "TransportRoute_schoolId_idx" ON "TransportRoute"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "TransportRoute_schoolId_code_key" ON "TransportRoute"("schoolId", "code");

-- CreateIndex
CREATE INDEX "TransportRouteFare_schoolId_idx" ON "TransportRouteFare"("schoolId");

-- CreateIndex
CREATE INDEX "TransportRouteStop_schoolId_idx" ON "TransportRouteStop"("schoolId");

-- CreateIndex
CREATE INDEX "TransportStaff_schoolId_idx" ON "TransportStaff"("schoolId");

-- CreateIndex
CREATE INDEX "TransportStaffAssignment_schoolId_idx" ON "TransportStaffAssignment"("schoolId");

-- CreateIndex
CREATE INDEX "TransportSubscription_schoolId_idx" ON "TransportSubscription"("schoolId");

-- CreateIndex
CREATE INDEX "TransportVehicle_schoolId_idx" ON "TransportVehicle"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "TransportVehicle_schoolId_registrationNo_key" ON "TransportVehicle"("schoolId", "registrationNo");

-- CreateIndex
CREATE INDEX "User_schoolId_idx" ON "User"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "User_schoolId_email_key" ON "User"("schoolId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "User_schoolId_phone_key" ON "User"("schoolId", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "User_schoolId_username_key" ON "User"("schoolId", "username");

-- CreateIndex
CREATE UNIQUE INDEX "User_schoolId_biometricId_key" ON "User"("schoolId", "biometricId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentProfile" ADD CONSTRAINT "StudentProfile_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuardianProfile" ADD CONSTRAINT "GuardianProfile_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentGuardianLink" ADD CONSTRAINT "StudentGuardianLink_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentDocument" ADD CONSTRAINT "StudentDocument_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentTimelineEntry" ADD CONSTRAINT "StudentTimelineEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentOptionalSubject" ADD CONSTRAINT "StudentOptionalSubject_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Syllabus" ADD CONSTRAINT "Syllabus_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notice" ADD CONSTRAINT "Notice_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Logbook" ADD CONSTRAINT "Logbook_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Homework" ADD CONSTRAINT "Homework_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Class" ADD CONSTRAINT "Class_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceLog" ADD CONSTRAINT "AttendanceLog_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicYear" ADD CONSTRAINT "AcademicYear_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingFeeRule" ADD CONSTRAINT "AccountingFeeRule_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingAdmission" ADD CONSTRAINT "AccountingAdmission_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingLedgerEntry" ADD CONSTRAINT "AccountingLedgerEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingPaymentAllocation" ADD CONSTRAINT "AccountingPaymentAllocation_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyBillingRun" ADD CONSTRAINT "MonthlyBillingRun_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromotionBatch" ADD CONSTRAINT "PromotionBatch_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingReceipt" ADD CONSTRAINT "AccountingReceipt_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LibraryCategory" ADD CONSTRAINT "LibraryCategory_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LibraryBook" ADD CONSTRAINT "LibraryBook_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LibraryBookCopy" ADD CONSTRAINT "LibraryBookCopy_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LibraryTransaction" ADD CONSTRAINT "LibraryTransaction_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LibrarySettings" ADD CONSTRAINT "LibrarySettings_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Exam" ADD CONSTRAINT "Exam_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamSchedule" ADD CONSTRAINT "ExamSchedule_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamVersion" ADD CONSTRAINT "ExamVersion_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamAuditLog" ADD CONSTRAINT "ExamAuditLog_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamResult" ADD CONSTRAINT "ExamResult_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamResultAssignment" ADD CONSTRAINT "ExamResultAssignment_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportLocation" ADD CONSTRAINT "TransportLocation_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportRoute" ADD CONSTRAINT "TransportRoute_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportRouteStop" ADD CONSTRAINT "TransportRouteStop_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportRouteFare" ADD CONSTRAINT "TransportRouteFare_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportVehicle" ADD CONSTRAINT "TransportVehicle_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportStaff" ADD CONSTRAINT "TransportStaff_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportStaffAssignment" ADD CONSTRAINT "TransportStaffAssignment_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportSubscription" ADD CONSTRAINT "TransportSubscription_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScholarshipScheme" ADD CONSTRAINT "ScholarshipScheme_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentScholarship" ADD CONSTRAINT "StudentScholarship_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnonymousMessage" ADD CONSTRAINT "AnonymousMessage_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnonymousMessageReply" ADD CONSTRAINT "AnonymousMessageReply_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

