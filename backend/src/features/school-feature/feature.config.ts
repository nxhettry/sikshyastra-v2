// Per-tenant module catalog. This is the backend twin of
// src/lib/features/config.ts on the frontend — keep both in sync when adding,
// renaming, or re-defaulting a feature key (same convention as the RBAC
// permission catalog split between src/lib/rbac/config.ts and
// backend/src/features/rbac/rbac.config.ts).

export const FEATURE_KEYS = [
  "dashboard",
  "mis",
  "staff_management",
  "staff_departments",
  "staff_duty_schedule",
  "staff_attendance",
  "staff_logbook_admin",
  "staff_homework_admin",
  "staff_payroll",
  "class_section_subject_management",
  "course_structure_management",
  "syllabus_management",
  "attendance_management",
  "fee_billing_management",
  "fee_auto_billing",
  "exam_result_management",
  "class_test_management",
  "school_accounting",
  "library_management",
  "transportation",
  "notice_announcement",
  "id_card_management",
  "reports",
  "user_role_permission",
  "school_settings",
] as const;

export type FeatureKey = (typeof FEATURE_KEYS)[number];

export const featureCatalog: Record<
  FeatureKey,
  { label: string; description: string; defaultEnabled: boolean }
> = {
  dashboard: {
    label: "Dashboard",
    description: "Main dashboard and high-level widgets.",
    defaultEnabled: true,
  },
  mis: {
    label: "MIS",
    description: "Management information system overview.",
    defaultEnabled: true,
  },
  staff_management: {
    label: "Teacher/Staff Management",
    description: "Staff directory, creation, and profile editing.",
    defaultEnabled: true,
  },
  staff_departments: {
    label: "Staff Departments",
    description: "Create and manage departments, assign heads and staff.",
    defaultEnabled: true,
  },
  staff_duty_schedule: {
    label: "Duty Schedule",
    description: "Teacher weekly duty/teaching schedule creator.",
    defaultEnabled: true,
  },
  staff_attendance: {
    label: "Staff Attendance",
    description: "Teacher/department-wise attendance, manual + biometric.",
    defaultEnabled: true,
  },
  staff_logbook_admin: {
    label: "Staff Logbook (admin overview)",
    description: "Admin-facing view of teacher logbooks.",
    defaultEnabled: true,
  },
  staff_homework_admin: {
    label: "Staff Homework (admin overview)",
    description: "Admin-facing view of homework assigned by teachers.",
    defaultEnabled: true,
  },
  staff_payroll: {
    label: "Staff Payroll",
    description: "Salary accrual, payment, bonuses, advances, and loans.",
    defaultEnabled: false,
  },
  class_section_subject_management: {
    label: "Class, Section, Subject Management",
    description: "Manage classes, sections, and subjects.",
    defaultEnabled: true,
  },
  course_structure_management: {
    label: "Course Structure",
    description:
      "Define multi-year/semester courses (e.g. a 3-year diploma with overlapping batches) beyond the default grade-based structure.",
    defaultEnabled: false,
  },
  syllabus_management: {
    label: "Syllabus",
    description: "Syllabus structure and curriculum topics.",
    defaultEnabled: false,
  },
  attendance_management: {
    label: "Attendance Management",
    description: "Student attendance records and reports.",
    defaultEnabled: true,
  },
  fee_billing_management: {
    label: "Fee/Billing Management",
    description: "Fee collection, ledgers, and receipts.",
    defaultEnabled: true,
  },
  fee_auto_billing: {
    label: "Fee Setup & Auto Billing",
    description:
      "Fee rules, course billing sessions and the automatic fee run. When off, fees are posted through Bulk Charges only and scholarships are flat yearly credits.",
    defaultEnabled: true,
  },
  exam_result_management: {
    label: "Exam & Result Management",
    description: "Exam scheduling, marks entry, and results.",
    defaultEnabled: true,
  },
  class_test_management: {
    label: "Class Tests",
    description: "Lightweight class tests — no finalize/publish chain, results stay out of report cards.",
    defaultEnabled: false,
  },
  school_accounting: {
    label: "Accounting",
    description: "Chart of accounts, journals, and financial reports.",
    defaultEnabled: true,
  },
  library_management: {
    label: "Library Management",
    description: "Library catalogue, transactions, and settings.",
    defaultEnabled: false,
  },
  transportation: {
    label: "Transportation",
    description: "Transport routes, vehicles, and subscriptions.",
    defaultEnabled: false,
  },
  notice_announcement: {
    label: "Notice/Announcement",
    description: "School notices and announcements.",
    defaultEnabled: true,
  },
  id_card_management: {
    label: "ID Card Management",
    description: "Generate and manage ID cards.",
    defaultEnabled: true,
  },
  reports: {
    label: "Reports",
    description: "Cross-module reporting.",
    defaultEnabled: true,
  },
  user_role_permission: {
    label: "Roles & Permissions",
    description: "Role-wise permission configuration.",
    defaultEnabled: true,
  },
  school_settings: {
    label: "School Settings",
    description: "School-level configuration.",
    defaultEnabled: true,
  },
};

// The only feature that can never be disabled — a school always has a
// dashboard to land on after login.
export const MANDATORY_FEATURES: FeatureKey[] = ["dashboard"];

export const isFeatureKey = (value: string): value is FeatureKey =>
  (FEATURE_KEYS as readonly string[]).includes(value);

export const getDefaultEnabledFeatureKeys = (): FeatureKey[] =>
  FEATURE_KEYS.filter((key) => featureCatalog[key].defaultEnabled);
