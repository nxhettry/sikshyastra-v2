-- DropIndex
DROP INDEX "AcademicYear_admissionStartDate_admissionEndDate_status_idx";

-- DropIndex
DROP INDEX "AcademicYear_englishStartDate_englishEndDate_idx";

-- DropIndex
DROP INDEX "AcademicYear_status_isDefault_idx";

-- DropIndex
DROP INDEX "Account_parentId_idx";

-- DropIndex
DROP INDEX "Account_type_idx";

-- DropIndex
DROP INDEX "AccountingAdmission_admissionDate_status_idx";

-- DropIndex
DROP INDEX "AccountingAdmission_batchId_status_idx";

-- DropIndex
DROP INDEX "AccountingAdmission_classId_sectionId_status_idx";

-- DropIndex
DROP INDEX "AccountingAdmission_studentUserId_academicYear_status_idx";

-- DropIndex
DROP INDEX "AccountingFeeRule_academicYear_isActive_idx";

-- DropIndex
DROP INDEX "AccountingFeeRule_batchId_isActive_idx";

-- DropIndex
DROP INDEX "AccountingFeeRule_classId_isActive_idx";

-- DropIndex
DROP INDEX "AccountingFeeRule_classId_sectionId_batchId_academicYear_idx";

-- DropIndex
DROP INDEX "AccountingFeeRule_sectionId_isActive_idx";

-- DropIndex
DROP INDEX "AccountingLedgerEntry_admissionId_entryDate_createdAt_idx";

-- DropIndex
DROP INDEX "AccountingLedgerEntry_admissionId_period_idx";

-- DropIndex
DROP INDEX "AccountingLedgerEntry_batchId_entryDate_idx";

-- DropIndex
DROP INDEX "AccountingLedgerEntry_receiptId_idx";

-- DropIndex
DROP INDEX "AccountingLedgerEntry_studentUserId_entryDate_idx";

-- DropIndex
DROP INDEX "AccountingPaymentAllocation_admissionId_period_idx";

-- DropIndex
DROP INDEX "AccountingPaymentAllocation_paymentEntryId_idx";

-- DropIndex
DROP INDEX "AccountingReceipt_admissionId_paymentDate_createdAt_idx";

-- DropIndex
DROP INDEX "AccountingReceipt_studentUserId_paymentDate_idx";

-- DropIndex
DROP INDEX "AnonymousMessage_createdAt_idx";

-- DropIndex
DROP INDEX "AnonymousMessage_isRead_idx";

-- DropIndex
DROP INDEX "AnonymousMessage_senderId_idx";

-- DropIndex
DROP INDEX "AnonymousMessageReply_messageId_idx";

-- DropIndex
DROP INDEX "AttendanceLog_timestamp_idx";

-- DropIndex
DROP INDEX "AttendanceLog_userId_timestamp_idx";

-- DropIndex
DROP INDEX "Batch_academicYearId_isActive_idx";

-- DropIndex
DROP INDEX "Batch_academicYear_isActive_idx";

-- DropIndex
DROP INDEX "Class_academicYear_isActive_idx";

-- DropIndex
DROP INDEX "Class_batchId_isActive_idx";

-- DropIndex
DROP INDEX "Class_classTeacher_isActive_idx";

-- DropIndex
DROP INDEX "Class_grade_academicYear_idx";

-- DropIndex
DROP INDEX "Class_parentClass_isActive_idx";

-- DropIndex
DROP INDEX "Exam_academicYear_status_idx";

-- DropIndex
DROP INDEX "Exam_finalized_status_idx";

-- DropIndex
DROP INDEX "Exam_startDate_endDate_idx";

-- DropIndex
DROP INDEX "ExamAuditLog_examId_createdAt_idx";

-- DropIndex
DROP INDEX "ExamResult_examId_classSectionId_idx";

-- DropIndex
DROP INDEX "ExamResult_studentId_examId_idx";

-- DropIndex
DROP INDEX "ExamResult_subjectId_idx";

-- DropIndex
DROP INDEX "ExamResultAssignment_examId_status_idx";

-- DropIndex
DROP INDEX "ExamResultAssignment_examId_teacherId_idx";

-- DropIndex
DROP INDEX "ExamSchedule_examId_classSectionId_idx";

-- DropIndex
DROP INDEX "ExamSchedule_examId_examDate_idx";

-- DropIndex
DROP INDEX "ExamSchedule_subjectId_idx";

-- DropIndex
DROP INDEX "ExamVersion_examId_createdAt_idx";

-- DropIndex
DROP INDEX "GuardianProfile_email_idx";

-- DropIndex
DROP INDEX "GuardianProfile_fullName_idx";

-- DropIndex
DROP INDEX "GuardianProfile_phone_idx";

-- DropIndex
DROP INDEX "Homework_classId_assignedDate_idx";

-- DropIndex
DROP INDEX "Homework_dueDate_idx";

-- DropIndex
DROP INDEX "Homework_subjectId_assignedDate_idx";

-- DropIndex
DROP INDEX "Homework_teacherId_assignedDate_idx";

-- DropIndex
DROP INDEX "InventoryItem_isActive_idx";

-- DropIndex
DROP INDEX "InventoryMovement_itemId_date_idx";

-- DropIndex
DROP INDEX "InventoryMovement_journalEntryId_idx";

-- DropIndex
DROP INDEX "JournalEntry_date_idx";

-- DropIndex
DROP INDEX "JournalEntry_sourceType_sourceId_idx";

-- DropIndex
DROP INDEX "JournalEntry_voucherType_idx";

-- DropIndex
DROP INDEX "JournalLine_accountId_idx";

-- DropIndex
DROP INDEX "JournalLine_journalEntryId_idx";

-- DropIndex
DROP INDEX "JournalLine_partyType_partyId_idx";

-- DropIndex
DROP INDEX "LibraryBook_author_idx";

-- DropIndex
DROP INDEX "LibraryBook_categoryId_idx";

-- DropIndex
DROP INDEX "LibraryBook_createdAt_idx";

-- DropIndex
DROP INDEX "LibraryBook_title_idx";

-- DropIndex
DROP INDEX "LibraryBookCopy_addedAt_idx";

-- DropIndex
DROP INDEX "LibraryBookCopy_bookId_idx";

-- DropIndex
DROP INDEX "LibraryBookCopy_status_idx";

-- DropIndex
DROP INDEX "LibraryCategory_isActive_idx";

-- DropIndex
DROP INDEX "LibraryCategory_name_idx";

-- DropIndex
DROP INDEX "LibraryTransaction_bookId_status_idx";

-- DropIndex
DROP INDEX "LibraryTransaction_copyBarcode_status_idx";

-- DropIndex
DROP INDEX "LibraryTransaction_createdAt_idx";

-- DropIndex
DROP INDEX "LibraryTransaction_dueDate_status_idx";

-- DropIndex
DROP INDEX "LibraryTransaction_userId_isFinePaid_idx";

-- DropIndex
DROP INDEX "LibraryTransaction_userId_status_idx";

-- DropIndex
DROP INDEX "Logbook_classId_sessionDate_idx";

-- DropIndex
DROP INDEX "Logbook_sessionDate_status_idx";

-- DropIndex
DROP INDEX "Logbook_subjectId_sessionDate_idx";

-- DropIndex
DROP INDEX "Logbook_teacherId_sessionDate_idx";

-- DropIndex
DROP INDEX "Logbook_teacherId_status_sessionDate_idx";

-- DropIndex
DROP INDEX "MonthlyBillingRun_billingMonth_status_idx";

-- DropIndex
DROP INDEX "MonthlyBillingRun_studentUserId_billingMonth_idx";

-- DropIndex
DROP INDEX "Notice_createdAt_idx";

-- DropIndex
DROP INDEX "Notice_expiresAt_idx";

-- DropIndex
DROP INDEX "Notice_isActive_idx";

-- DropIndex
DROP INDEX "Notice_type_isActive_idx";

-- DropIndex
DROP INDEX "PromotionBatch_createdAt_idx";

-- DropIndex
DROP INDEX "PromotionBatch_createdBy_idx";

-- DropIndex
DROP INDEX "PromotionBatch_targetClassId_academicYear_idx";

-- DropIndex
DROP INDEX "RolePermission_role_idx";

-- DropIndex
DROP INDEX "Schedule_academicYear_isActive_idx";

-- DropIndex
DROP INDEX "Schedule_isActive_idx";

-- DropIndex
DROP INDEX "Schedule_teacherId_isActive_effectiveFrom_idx";

-- DropIndex
DROP INDEX "ScholarshipScheme_isActive_idx";

-- DropIndex
DROP INDEX "StudentDocument_studentId_category_idx";

-- DropIndex
DROP INDEX "StudentDocument_uploadedAt_idx";

-- DropIndex
DROP INDEX "StudentGuardianLink_guardianId_relationship_idx";

-- DropIndex
DROP INDEX "StudentGuardianLink_studentId_isPrimary_idx";

-- DropIndex
DROP INDEX "StudentOptionalSubject_studentId_academicYear_idx";

-- DropIndex
DROP INDEX "StudentOptionalSubject_subjectId_academicYear_idx";

-- DropIndex
DROP INDEX "StudentProfile_admissionDate_status_idx";

-- DropIndex
DROP INDEX "StudentProfile_batchId_status_idx";

-- DropIndex
DROP INDEX "StudentProfile_classId_sectionId_status_idx";

-- DropIndex
DROP INDEX "StudentProfile_rollNumber_idx";

-- DropIndex
DROP INDEX "StudentProfile_status_academicYear_idx";

-- DropIndex
DROP INDEX "StudentScholarship_schemeId_status_idx";

-- DropIndex
DROP INDEX "StudentScholarship_studentId_status_idx";

-- DropIndex
DROP INDEX "StudentTimelineEntry_category_occurredAt_idx";

-- DropIndex
DROP INDEX "StudentTimelineEntry_entryType_occurredAt_idx";

-- DropIndex
DROP INDEX "StudentTimelineEntry_studentId_occurredAt_idx";

-- DropIndex
DROP INDEX "Subject_category_isActive_idx";

-- DropIndex
DROP INDEX "Subject_classId_isActive_idx";

-- DropIndex
DROP INDEX "Subject_name_idx";

-- DropIndex
DROP INDEX "Syllabus_isActive_subjectId_idx";

-- DropIndex
DROP INDEX "Syllabus_subjectId_academicYear_idx";

-- DropIndex
DROP INDEX "Syllabus_subjectId_classId_isActive_idx";

-- DropIndex
DROP INDEX "TransportLocation_isActive_name_idx";

-- DropIndex
DROP INDEX "TransportRoute_isActive_idx";

-- DropIndex
DROP INDEX "TransportRoute_startLocationId_endLocationId_idx";

-- DropIndex
DROP INDEX "TransportRouteFare_routeId_idx";

-- DropIndex
DROP INDEX "TransportRouteStop_routeId_sequence_idx";

-- DropIndex
DROP INDEX "TransportStaff_role_isActive_idx";

-- DropIndex
DROP INDEX "TransportStaffAssignment_staffId_isActive_idx";

-- DropIndex
DROP INDEX "TransportStaffAssignment_vehicleId_isActive_idx";

-- DropIndex
DROP INDEX "TransportSubscription_routeId_status_idx";

-- DropIndex
DROP INDEX "TransportSubscription_studentUserId_status_idx";

-- DropIndex
DROP INDEX "TransportVehicle_isActive_idx";

-- DropIndex
DROP INDEX "TransportVehicle_routeId_isActive_idx";

-- CreateIndex
CREATE INDEX "AcademicYear_schoolId_status_isDefault_idx" ON "AcademicYear"("schoolId", "status", "isDefault");

-- CreateIndex
CREATE INDEX "AcademicYear_schoolId_englishStartDate_englishEndDate_idx" ON "AcademicYear"("schoolId", "englishStartDate", "englishEndDate");

-- CreateIndex
CREATE INDEX "AcademicYear_schoolId_admissionStartDate_admissionEndDate_s_idx" ON "AcademicYear"("schoolId", "admissionStartDate", "admissionEndDate", "status");

-- CreateIndex
CREATE INDEX "Account_schoolId_type_idx" ON "Account"("schoolId", "type");

-- CreateIndex
CREATE INDEX "Account_schoolId_parentId_idx" ON "Account"("schoolId", "parentId");

-- CreateIndex
CREATE INDEX "AccountingAdmission_schoolId_studentUserId_academicYear_sta_idx" ON "AccountingAdmission"("schoolId", "studentUserId", "academicYear", "status");

-- CreateIndex
CREATE INDEX "AccountingAdmission_schoolId_batchId_status_idx" ON "AccountingAdmission"("schoolId", "batchId", "status");

-- CreateIndex
CREATE INDEX "AccountingAdmission_schoolId_classId_sectionId_status_idx" ON "AccountingAdmission"("schoolId", "classId", "sectionId", "status");

-- CreateIndex
CREATE INDEX "AccountingAdmission_schoolId_admissionDate_status_idx" ON "AccountingAdmission"("schoolId", "admissionDate", "status");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_schoolId_classId_isActive_idx" ON "AccountingFeeRule"("schoolId", "classId", "isActive");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_schoolId_sectionId_isActive_idx" ON "AccountingFeeRule"("schoolId", "sectionId", "isActive");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_schoolId_batchId_isActive_idx" ON "AccountingFeeRule"("schoolId", "batchId", "isActive");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_schoolId_academicYear_isActive_idx" ON "AccountingFeeRule"("schoolId", "academicYear", "isActive");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_schoolId_classId_sectionId_batchId_academ_idx" ON "AccountingFeeRule"("schoolId", "classId", "sectionId", "batchId", "academicYear");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_schoolId_admissionId_entryDate_create_idx" ON "AccountingLedgerEntry"("schoolId", "admissionId", "entryDate", "createdAt");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_schoolId_admissionId_period_idx" ON "AccountingLedgerEntry"("schoolId", "admissionId", "period");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_schoolId_studentUserId_entryDate_idx" ON "AccountingLedgerEntry"("schoolId", "studentUserId", "entryDate");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_schoolId_batchId_entryDate_idx" ON "AccountingLedgerEntry"("schoolId", "batchId", "entryDate");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_schoolId_receiptId_idx" ON "AccountingLedgerEntry"("schoolId", "receiptId");

-- CreateIndex
CREATE INDEX "AccountingPaymentAllocation_schoolId_admissionId_period_idx" ON "AccountingPaymentAllocation"("schoolId", "admissionId", "period");

-- CreateIndex
CREATE INDEX "AccountingPaymentAllocation_schoolId_paymentEntryId_idx" ON "AccountingPaymentAllocation"("schoolId", "paymentEntryId");

-- CreateIndex
CREATE INDEX "AccountingReceipt_schoolId_admissionId_paymentDate_createdA_idx" ON "AccountingReceipt"("schoolId", "admissionId", "paymentDate", "createdAt");

-- CreateIndex
CREATE INDEX "AccountingReceipt_schoolId_studentUserId_paymentDate_idx" ON "AccountingReceipt"("schoolId", "studentUserId", "paymentDate");

-- CreateIndex
CREATE INDEX "AnonymousMessage_schoolId_createdAt_idx" ON "AnonymousMessage"("schoolId", "createdAt");

-- CreateIndex
CREATE INDEX "AnonymousMessage_schoolId_isRead_idx" ON "AnonymousMessage"("schoolId", "isRead");

-- CreateIndex
CREATE INDEX "AnonymousMessage_schoolId_senderId_idx" ON "AnonymousMessage"("schoolId", "senderId");

-- CreateIndex
CREATE INDEX "AnonymousMessageReply_schoolId_messageId_idx" ON "AnonymousMessageReply"("schoolId", "messageId");

-- CreateIndex
CREATE INDEX "AttendanceLog_schoolId_timestamp_idx" ON "AttendanceLog"("schoolId", "timestamp");

-- CreateIndex
CREATE INDEX "AttendanceLog_schoolId_userId_timestamp_idx" ON "AttendanceLog"("schoolId", "userId", "timestamp");

-- CreateIndex
CREATE INDEX "Batch_schoolId_academicYear_isActive_idx" ON "Batch"("schoolId", "academicYear", "isActive");

-- CreateIndex
CREATE INDEX "Batch_schoolId_academicYearId_isActive_idx" ON "Batch"("schoolId", "academicYearId", "isActive");

-- CreateIndex
CREATE INDEX "Class_schoolId_grade_academicYear_idx" ON "Class"("schoolId", "grade", "academicYear");

-- CreateIndex
CREATE INDEX "Class_schoolId_batchId_isActive_idx" ON "Class"("schoolId", "batchId", "isActive");

-- CreateIndex
CREATE INDEX "Class_schoolId_academicYear_isActive_idx" ON "Class"("schoolId", "academicYear", "isActive");

-- CreateIndex
CREATE INDEX "Class_schoolId_classTeacher_isActive_idx" ON "Class"("schoolId", "classTeacher", "isActive");

-- CreateIndex
CREATE INDEX "Class_schoolId_parentClass_isActive_idx" ON "Class"("schoolId", "parentClass", "isActive");

-- CreateIndex
CREATE INDEX "Exam_schoolId_academicYear_status_idx" ON "Exam"("schoolId", "academicYear", "status");

-- CreateIndex
CREATE INDEX "Exam_schoolId_finalized_status_idx" ON "Exam"("schoolId", "finalized", "status");

-- CreateIndex
CREATE INDEX "Exam_schoolId_startDate_endDate_idx" ON "Exam"("schoolId", "startDate", "endDate");

-- CreateIndex
CREATE INDEX "ExamAuditLog_schoolId_examId_createdAt_idx" ON "ExamAuditLog"("schoolId", "examId", "createdAt");

-- CreateIndex
CREATE INDEX "ExamResult_schoolId_examId_classSectionId_idx" ON "ExamResult"("schoolId", "examId", "classSectionId");

-- CreateIndex
CREATE INDEX "ExamResult_schoolId_studentId_examId_idx" ON "ExamResult"("schoolId", "studentId", "examId");

-- CreateIndex
CREATE INDEX "ExamResult_schoolId_subjectId_idx" ON "ExamResult"("schoolId", "subjectId");

-- CreateIndex
CREATE INDEX "ExamResultAssignment_schoolId_examId_teacherId_idx" ON "ExamResultAssignment"("schoolId", "examId", "teacherId");

-- CreateIndex
CREATE INDEX "ExamResultAssignment_schoolId_examId_status_idx" ON "ExamResultAssignment"("schoolId", "examId", "status");

-- CreateIndex
CREATE INDEX "ExamSchedule_schoolId_examId_classSectionId_idx" ON "ExamSchedule"("schoolId", "examId", "classSectionId");

-- CreateIndex
CREATE INDEX "ExamSchedule_schoolId_examId_examDate_idx" ON "ExamSchedule"("schoolId", "examId", "examDate");

-- CreateIndex
CREATE INDEX "ExamSchedule_schoolId_subjectId_idx" ON "ExamSchedule"("schoolId", "subjectId");

-- CreateIndex
CREATE INDEX "ExamVersion_schoolId_examId_createdAt_idx" ON "ExamVersion"("schoolId", "examId", "createdAt");

-- CreateIndex
CREATE INDEX "GuardianProfile_schoolId_phone_idx" ON "GuardianProfile"("schoolId", "phone");

-- CreateIndex
CREATE INDEX "GuardianProfile_schoolId_email_idx" ON "GuardianProfile"("schoolId", "email");

-- CreateIndex
CREATE INDEX "GuardianProfile_schoolId_fullName_idx" ON "GuardianProfile"("schoolId", "fullName");

-- CreateIndex
CREATE INDEX "Homework_schoolId_teacherId_assignedDate_idx" ON "Homework"("schoolId", "teacherId", "assignedDate");

-- CreateIndex
CREATE INDEX "Homework_schoolId_classId_assignedDate_idx" ON "Homework"("schoolId", "classId", "assignedDate");

-- CreateIndex
CREATE INDEX "Homework_schoolId_subjectId_assignedDate_idx" ON "Homework"("schoolId", "subjectId", "assignedDate");

-- CreateIndex
CREATE INDEX "Homework_schoolId_dueDate_idx" ON "Homework"("schoolId", "dueDate");

-- CreateIndex
CREATE INDEX "InventoryItem_schoolId_isActive_idx" ON "InventoryItem"("schoolId", "isActive");

-- CreateIndex
CREATE INDEX "InventoryMovement_schoolId_itemId_date_idx" ON "InventoryMovement"("schoolId", "itemId", "date");

-- CreateIndex
CREATE INDEX "InventoryMovement_schoolId_journalEntryId_idx" ON "InventoryMovement"("schoolId", "journalEntryId");

-- CreateIndex
CREATE INDEX "JournalEntry_schoolId_date_idx" ON "JournalEntry"("schoolId", "date");

-- CreateIndex
CREATE INDEX "JournalEntry_schoolId_voucherType_idx" ON "JournalEntry"("schoolId", "voucherType");

-- CreateIndex
CREATE INDEX "JournalEntry_schoolId_sourceType_sourceId_idx" ON "JournalEntry"("schoolId", "sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "JournalLine_schoolId_accountId_idx" ON "JournalLine"("schoolId", "accountId");

-- CreateIndex
CREATE INDEX "JournalLine_schoolId_journalEntryId_idx" ON "JournalLine"("schoolId", "journalEntryId");

-- CreateIndex
CREATE INDEX "JournalLine_schoolId_partyType_partyId_idx" ON "JournalLine"("schoolId", "partyType", "partyId");

-- CreateIndex
CREATE INDEX "LibraryBook_schoolId_title_idx" ON "LibraryBook"("schoolId", "title");

-- CreateIndex
CREATE INDEX "LibraryBook_schoolId_author_idx" ON "LibraryBook"("schoolId", "author");

-- CreateIndex
CREATE INDEX "LibraryBook_schoolId_categoryId_idx" ON "LibraryBook"("schoolId", "categoryId");

-- CreateIndex
CREATE INDEX "LibraryBook_schoolId_createdAt_idx" ON "LibraryBook"("schoolId", "createdAt");

-- CreateIndex
CREATE INDEX "LibraryBookCopy_schoolId_bookId_idx" ON "LibraryBookCopy"("schoolId", "bookId");

-- CreateIndex
CREATE INDEX "LibraryBookCopy_schoolId_status_idx" ON "LibraryBookCopy"("schoolId", "status");

-- CreateIndex
CREATE INDEX "LibraryBookCopy_schoolId_addedAt_idx" ON "LibraryBookCopy"("schoolId", "addedAt");

-- CreateIndex
CREATE INDEX "LibraryCategory_schoolId_isActive_idx" ON "LibraryCategory"("schoolId", "isActive");

-- CreateIndex
CREATE INDEX "LibraryCategory_schoolId_name_idx" ON "LibraryCategory"("schoolId", "name");

-- CreateIndex
CREATE INDEX "LibraryTransaction_schoolId_userId_status_idx" ON "LibraryTransaction"("schoolId", "userId", "status");

-- CreateIndex
CREATE INDEX "LibraryTransaction_schoolId_bookId_status_idx" ON "LibraryTransaction"("schoolId", "bookId", "status");

-- CreateIndex
CREATE INDEX "LibraryTransaction_schoolId_copyBarcode_status_idx" ON "LibraryTransaction"("schoolId", "copyBarcode", "status");

-- CreateIndex
CREATE INDEX "LibraryTransaction_schoolId_dueDate_status_idx" ON "LibraryTransaction"("schoolId", "dueDate", "status");

-- CreateIndex
CREATE INDEX "LibraryTransaction_schoolId_createdAt_idx" ON "LibraryTransaction"("schoolId", "createdAt");

-- CreateIndex
CREATE INDEX "LibraryTransaction_schoolId_userId_isFinePaid_idx" ON "LibraryTransaction"("schoolId", "userId", "isFinePaid");

-- CreateIndex
CREATE INDEX "Logbook_schoolId_teacherId_sessionDate_idx" ON "Logbook"("schoolId", "teacherId", "sessionDate");

-- CreateIndex
CREATE INDEX "Logbook_schoolId_classId_sessionDate_idx" ON "Logbook"("schoolId", "classId", "sessionDate");

-- CreateIndex
CREATE INDEX "Logbook_schoolId_subjectId_sessionDate_idx" ON "Logbook"("schoolId", "subjectId", "sessionDate");

-- CreateIndex
CREATE INDEX "Logbook_schoolId_teacherId_status_sessionDate_idx" ON "Logbook"("schoolId", "teacherId", "status", "sessionDate");

-- CreateIndex
CREATE INDEX "Logbook_schoolId_sessionDate_status_idx" ON "Logbook"("schoolId", "sessionDate", "status");

-- CreateIndex
CREATE INDEX "MonthlyBillingRun_schoolId_billingMonth_status_idx" ON "MonthlyBillingRun"("schoolId", "billingMonth", "status");

-- CreateIndex
CREATE INDEX "MonthlyBillingRun_schoolId_studentUserId_billingMonth_idx" ON "MonthlyBillingRun"("schoolId", "studentUserId", "billingMonth");

-- CreateIndex
CREATE INDEX "Notice_schoolId_createdAt_idx" ON "Notice"("schoolId", "createdAt");

-- CreateIndex
CREATE INDEX "Notice_schoolId_type_isActive_idx" ON "Notice"("schoolId", "type", "isActive");

-- CreateIndex
CREATE INDEX "Notice_schoolId_isActive_idx" ON "Notice"("schoolId", "isActive");

-- CreateIndex
CREATE INDEX "Notice_schoolId_expiresAt_idx" ON "Notice"("schoolId", "expiresAt");

-- CreateIndex
CREATE INDEX "PromotionBatch_schoolId_targetClassId_academicYear_idx" ON "PromotionBatch"("schoolId", "targetClassId", "academicYear");

-- CreateIndex
CREATE INDEX "PromotionBatch_schoolId_createdAt_idx" ON "PromotionBatch"("schoolId", "createdAt");

-- CreateIndex
CREATE INDEX "PromotionBatch_schoolId_createdBy_idx" ON "PromotionBatch"("schoolId", "createdBy");

-- CreateIndex
CREATE INDEX "RolePermission_schoolId_role_idx" ON "RolePermission"("schoolId", "role");

-- CreateIndex
CREATE INDEX "Schedule_schoolId_teacherId_isActive_effectiveFrom_idx" ON "Schedule"("schoolId", "teacherId", "isActive", "effectiveFrom");

-- CreateIndex
CREATE INDEX "Schedule_schoolId_academicYear_isActive_idx" ON "Schedule"("schoolId", "academicYear", "isActive");

-- CreateIndex
CREATE INDEX "Schedule_schoolId_isActive_idx" ON "Schedule"("schoolId", "isActive");

-- CreateIndex
CREATE INDEX "ScholarshipScheme_schoolId_isActive_idx" ON "ScholarshipScheme"("schoolId", "isActive");

-- CreateIndex
CREATE INDEX "StudentDocument_schoolId_studentId_category_idx" ON "StudentDocument"("schoolId", "studentId", "category");

-- CreateIndex
CREATE INDEX "StudentDocument_schoolId_uploadedAt_idx" ON "StudentDocument"("schoolId", "uploadedAt");

-- CreateIndex
CREATE INDEX "StudentGuardianLink_schoolId_guardianId_relationship_idx" ON "StudentGuardianLink"("schoolId", "guardianId", "relationship");

-- CreateIndex
CREATE INDEX "StudentGuardianLink_schoolId_studentId_isPrimary_idx" ON "StudentGuardianLink"("schoolId", "studentId", "isPrimary");

-- CreateIndex
CREATE INDEX "StudentOptionalSubject_schoolId_studentId_academicYear_idx" ON "StudentOptionalSubject"("schoolId", "studentId", "academicYear");

-- CreateIndex
CREATE INDEX "StudentOptionalSubject_schoolId_subjectId_academicYear_idx" ON "StudentOptionalSubject"("schoolId", "subjectId", "academicYear");

-- CreateIndex
CREATE INDEX "StudentProfile_schoolId_status_academicYear_idx" ON "StudentProfile"("schoolId", "status", "academicYear");

-- CreateIndex
CREATE INDEX "StudentProfile_schoolId_classId_sectionId_status_idx" ON "StudentProfile"("schoolId", "classId", "sectionId", "status");

-- CreateIndex
CREATE INDEX "StudentProfile_schoolId_batchId_status_idx" ON "StudentProfile"("schoolId", "batchId", "status");

-- CreateIndex
CREATE INDEX "StudentProfile_schoolId_admissionDate_status_idx" ON "StudentProfile"("schoolId", "admissionDate", "status");

-- CreateIndex
CREATE INDEX "StudentProfile_schoolId_rollNumber_idx" ON "StudentProfile"("schoolId", "rollNumber");

-- CreateIndex
CREATE INDEX "StudentScholarship_schoolId_studentId_status_idx" ON "StudentScholarship"("schoolId", "studentId", "status");

-- CreateIndex
CREATE INDEX "StudentScholarship_schoolId_schemeId_status_idx" ON "StudentScholarship"("schoolId", "schemeId", "status");

-- CreateIndex
CREATE INDEX "StudentTimelineEntry_schoolId_studentId_occurredAt_idx" ON "StudentTimelineEntry"("schoolId", "studentId", "occurredAt");

-- CreateIndex
CREATE INDEX "StudentTimelineEntry_schoolId_category_occurredAt_idx" ON "StudentTimelineEntry"("schoolId", "category", "occurredAt");

-- CreateIndex
CREATE INDEX "StudentTimelineEntry_schoolId_entryType_occurredAt_idx" ON "StudentTimelineEntry"("schoolId", "entryType", "occurredAt");

-- CreateIndex
CREATE INDEX "Subject_schoolId_name_idx" ON "Subject"("schoolId", "name");

-- CreateIndex
CREATE INDEX "Subject_schoolId_category_isActive_idx" ON "Subject"("schoolId", "category", "isActive");

-- CreateIndex
CREATE INDEX "Subject_schoolId_classId_isActive_idx" ON "Subject"("schoolId", "classId", "isActive");

-- CreateIndex
CREATE INDEX "Syllabus_schoolId_subjectId_academicYear_idx" ON "Syllabus"("schoolId", "subjectId", "academicYear");

-- CreateIndex
CREATE INDEX "Syllabus_schoolId_isActive_subjectId_idx" ON "Syllabus"("schoolId", "isActive", "subjectId");

-- CreateIndex
CREATE INDEX "Syllabus_schoolId_subjectId_classId_isActive_idx" ON "Syllabus"("schoolId", "subjectId", "classId", "isActive");

-- CreateIndex
CREATE INDEX "TransportLocation_schoolId_isActive_name_idx" ON "TransportLocation"("schoolId", "isActive", "name");

-- CreateIndex
CREATE INDEX "TransportRoute_schoolId_startLocationId_endLocationId_idx" ON "TransportRoute"("schoolId", "startLocationId", "endLocationId");

-- CreateIndex
CREATE INDEX "TransportRoute_schoolId_isActive_idx" ON "TransportRoute"("schoolId", "isActive");

-- CreateIndex
CREATE INDEX "TransportRouteFare_schoolId_routeId_idx" ON "TransportRouteFare"("schoolId", "routeId");

-- CreateIndex
CREATE INDEX "TransportRouteStop_schoolId_routeId_sequence_idx" ON "TransportRouteStop"("schoolId", "routeId", "sequence");

-- CreateIndex
CREATE INDEX "TransportStaff_schoolId_role_isActive_idx" ON "TransportStaff"("schoolId", "role", "isActive");

-- CreateIndex
CREATE INDEX "TransportStaffAssignment_schoolId_vehicleId_isActive_idx" ON "TransportStaffAssignment"("schoolId", "vehicleId", "isActive");

-- CreateIndex
CREATE INDEX "TransportStaffAssignment_schoolId_staffId_isActive_idx" ON "TransportStaffAssignment"("schoolId", "staffId", "isActive");

-- CreateIndex
CREATE INDEX "TransportSubscription_schoolId_routeId_status_idx" ON "TransportSubscription"("schoolId", "routeId", "status");

-- CreateIndex
CREATE INDEX "TransportSubscription_schoolId_studentUserId_status_idx" ON "TransportSubscription"("schoolId", "studentUserId", "status");

-- CreateIndex
CREATE INDEX "TransportVehicle_schoolId_routeId_isActive_idx" ON "TransportVehicle"("schoolId", "routeId", "isActive");

-- CreateIndex
CREATE INDEX "TransportVehicle_schoolId_isActive_idx" ON "TransportVehicle"("schoolId", "isActive");
