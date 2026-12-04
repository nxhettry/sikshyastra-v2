// Every Prisma model that carries a `schoolId` column and must be
// automatically filtered/stamped by the tenant-scoping client extension
// (see prisma.ts). School and PlatformAdmin are deliberately excluded —
// they are the tenant table and the cross-tenant platform identity.
export const TENANT_SCOPED_MODELS = new Set<string>([
  "User",
  "StudentProfile",
  "GuardianProfile",
  "StudentGuardianLink",
  "StudentDocument",
  "StudentTimelineEntry",
  "Subject",
  "StudentOptionalSubject",
  "Syllabus",
  "Schedule",
  "ClassRoutine",
  "RoutineSlot",
  "RoutinePeriod",
  "RolePermission",
  "Notice",
  "PushSubscription",
  "Logbook",
  "Homework",
  "ClassNote",
  "CalendarEvent",
  "LoginEvent",
  "Class",
  "Batch",
  "AttendanceLog",
  "BiometricDeviceUser",
  "AttendanceAuditLog",
  "AcademicYear",
  "AccountingFeeRule",
  "AccountingAdmission",
  "AccountingLedgerEntry",
  "AccountingPaymentAllocation",
  "MonthlyBillingRun",
  "StudentBulkImportBatch",
  "StudentBulkImportRow",
  "PromotionBatch",
  "AccountingReceipt",
  "Account",
  "JournalEntry",
  "JournalLine",
  "InventoryItem",
  "InventoryMovement",
  "LibraryCategory",
  "LibraryBook",
  "LibraryBookCopy",
  "LibraryTransaction",
  "LibrarySettings",
  "Exam",
  "ExamSchedule",
  "ExamVersion",
  "ExamAuditLog",
  "ExamResult",
  "ExamResultAssignment",
  "ExamSymbolScheme",
  "SymbolSequence",
  "SymbolNumber",
  "PrintPreference",
  "ClassTest",
  "ClassTestResult",
  "TransportLocation",
  "TransportRoute",
  "TransportRouteStop",
  "TransportRouteFare",
  "TransportVehicle",
  "TransportStaff",
  "TransportStaffAssignment",
  "TransportSubscription",
  "ScholarshipScheme",
  "CourseSession",
  "FeeHead",
  "StudentFeeInstallment",
  "CreditNote",
  "FeeRefund",
  "StudentScholarship",
  "AnonymousMessage",
  "AnonymousMessageReply",
  "SchoolFeature",
  "Department",
  "StaffAttendance",
  "StudentAttendance",
  "StaffSalaryProfile",
  "PayrollPeriod",
  "InventoryBatch",
  "Vendor",
  "PurchaseBill",
  "PurchaseBillLine",
  "ExpenseEntry",
  "ExpenseEntryLine",
  "VendorPaymentAllocation",
  "VoucherSequence",
  "Asset",
  "AssetDepreciationEntry",
  "EmailLog",
  "PasswordResetToken",
  "FiscalYear",
  "Course",
  "ClassHistory",
  "StudentEnrollment",
  "AcademicTerm",
  "BatchPlacement",
  "DharautiTransaction",
]);

// Operations that resolve a single row and support Prisma's "extended where"
// merge (an extra equality field alongside the actual unique key). Verified
// empirically against Prisma 7 + the PrismaPg adapter before this extension
// was written — see git history for the throwaway verification script.
export const SINGULAR_WHERE_OPERATIONS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "update",
  "delete",
]);

export const PLURAL_WHERE_OPERATIONS = new Set([
  "findMany",
  "findFirst",
  "findFirstOrThrow",
  "updateMany",
  "deleteMany",
  "count",
  "aggregate",
  "groupBy",
]);

export const CREATE_OPERATIONS = new Set(["create"]);
export const CREATE_MANY_OPERATIONS = new Set(["createMany", "createManyAndReturn"]);
export const UPSERT_OPERATIONS = new Set(["upsert"]);

// updateMany/updateManyAndReturn both take a plain `where`, so they ride the
// same merge path as PLURAL_WHERE_OPERATIONS — listed separately only so
// KNOWN_OPERATIONS below can be assembled from named sets without duplicating
// "updateMany" by hand.
export const UPDATE_MANY_RETURN_OPERATIONS = new Set(["updateManyAndReturn"]);

// Every operation the extension in prisma.ts knows how to scope. Any
// operation on a tenant-scoped model that isn't in this set is rejected
// outright — a new Prisma release adding an operation we haven't reviewed
// must fail loudly, not silently run unscoped against every tenant's data.
export const KNOWN_OPERATIONS = new Set<string>([
  ...SINGULAR_WHERE_OPERATIONS,
  ...PLURAL_WHERE_OPERATIONS,
  ...CREATE_OPERATIONS,
  ...CREATE_MANY_OPERATIONS,
  ...UPSERT_OPERATIONS,
  ...UPDATE_MANY_RETURN_OPERATIONS,
]);
