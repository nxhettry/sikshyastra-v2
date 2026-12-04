import type { PermissionKey } from "./config";
import type { FeatureKey } from "../features/config";

// Single source of truth for "what permission does each admin surface require".
// Both the sidebar filter and the route-guard (proxy.ts) consume this.
//
// Semantics: ANY of the listed keys grants access (OR semantics).
// Use a SHORT key — first match wins inside path-prefix lookups, so order matters.

export type AdminSectionId =
  | "dashboard"
  | "mis"
  | "staff_management"
  | "logbook_review"
  | "class_section_subject_management"
  | "attendance_management"
  | "fee_billing_management"
  | "exam_result_management"
  | "class_test_management"
  | "school_accounting"
  | "library_management"
  | "transportation"
  | "notice_announcement"
  | "school_calendar"
  | "id_card_management"
  | "reports"
  | "user_role_permission"
  | "school_settings";

export const sectionPermissions: Record<AdminSectionId, PermissionKey[]> = {
  dashboard: ["dashboard:view"],
  mis: ["dashboard:view"], // MIS is high-level overview — anyone with dashboard:view can see it
  staff_management: ["users:manage", "students:view_basic", "payroll:view"],
  logbook_review: [
    "attendance:view_all",
    "attendance:manage",
    "schedule:view",
    "schedule:manage",
    "course_completion:manage",
  ],
  class_section_subject_management: [
    "classes:manage",
    "subjects:manage",
    "syllabi:manage",
    "syllabus:view",
    "students:view_basic",
  ],
  attendance_management: [
    "attendance:view_all",
    "attendance:manage",
  ],
  fee_billing_management: [
    "fees:manage",
    "ledger:manage",
    "finance:manage",
    "fee_structure:manage",
    "receipts:manage",
    "accounting:fee_rules:view",
    "accounting:fee_rules:manage",
    "accounting:students:view",
    "accounting:admissions:create",
    "accounting:collections:create",
  ],
  exam_result_management: [
    "results:manage",
    "results:enter",
    "results:review",
    "results:publish",
    "exams:view",
    "exams:manage",
  ],
  class_test_management: [
    "class_tests:view",
    "class_tests:view_own",
    "class_tests:manage",
    "class_tests:enter_marks",
  ],
  school_accounting: [
    "finance:manage",
    "fees:manage",
    "ledger:manage",
    "accounting:settings:manage",
    "payroll:view",
    "accounting:students:view",
    "accounting:fee_rules:view",
  ],
  library_management: [
    "library:view",
    "library:books:manage",
    "library:transactions:manage",
    "library:settings:manage",
  ],
  transportation: [
    "transport:view",
    "transport:locations:manage",
    "transport:routes:manage",
    "transport:vehicles:manage",
    "transport:staff:manage",
    "transport:subscriptions:manage",
    "transport:billing:run",
  ],
  notice_announcement: ["notices:view", "notices:manage"],
  // Editing is gated server-side on notices:manage; viewers see it read-only.
  school_calendar: ["notices:view", "notices:manage"],
  id_card_management: ["users:manage", "students:view_basic"],
  reports: ["finance:manage", "results:manage", "attendance:view_all"],
  user_role_permission: ["users:manage", "roles:manage", "roles:view"],
  school_settings: ["users:manage", "payroll:view", "accounting:students:view"],
};

// AdminSectionId -> the single feature flag that gates it. Most sections map
// 1:1 onto a feature key of the same name (see src/lib/features/config.ts);
// a few (reports, school_accounting) reuse another module's key because they
// don't have their own catalog default plan-list entry.
export const sectionFeatures: Record<AdminSectionId, FeatureKey> = {
  dashboard: "dashboard",
  mis: "mis",
  staff_management: "staff_management",
  logbook_review: "staff_logbook_admin",
  class_section_subject_management: "class_section_subject_management",
  attendance_management: "attendance_management",
  fee_billing_management: "fee_billing_management",
  exam_result_management: "exam_result_management",
  class_test_management: "class_test_management",
  school_accounting: "school_accounting",
  library_management: "library_management",
  transportation: "transportation",
  notice_announcement: "notice_announcement",
  school_calendar: "notice_announcement",
  id_card_management: "id_card_management",
  reports: "reports",
  user_role_permission: "user_role_permission",
  school_settings: "school_settings",
};

// URL-prefix → permission keys (used by proxy.ts on every navigation).
// Order matters: longer/more specific prefixes MUST come before shorter ones.
export const adminPathPermissions: Array<{
  prefix: string;
  permissions: PermissionKey[];
}> = [
  { prefix: "/admin/logs", permissions: sectionPermissions.logbook_review },
  { prefix: "/admin/permissions", permissions: sectionPermissions.user_role_permission },
  { prefix: "/admin/user", permissions: sectionPermissions.staff_management },
  { prefix: "/admin/accounting", permissions: sectionPermissions.fee_billing_management },
  { prefix: "/admin/library", permissions: sectionPermissions.library_management },
  { prefix: "/admin/transport", permissions: sectionPermissions.transportation },
  { prefix: "/admin/class", permissions: sectionPermissions.class_section_subject_management },
  // /admin (root) is checked separately with dashboard:view
];

// Same shape as adminPathPermissions, but for feature flags — a school with
// the module toggled off gets redirected here too, not just permission-gated.
export const adminPathFeatures: Array<{
  prefix: string;
  features: FeatureKey[];
}> = [
  { prefix: "/admin/logs", features: [sectionFeatures.logbook_review] },
  { prefix: "/admin/permissions", features: [sectionFeatures.user_role_permission] },
  { prefix: "/admin/user", features: [sectionFeatures.staff_management] },
  { prefix: "/admin/accounting", features: [sectionFeatures.fee_billing_management] },
  { prefix: "/admin/library", features: [sectionFeatures.library_management] },
  { prefix: "/admin/transport", features: [sectionFeatures.transportation] },
  { prefix: "/admin/class", features: [sectionFeatures.class_section_subject_management] },
];

// Default "landing section" priority per role — falls back to first allowed permitted page
// when a user is redirected away from a section they can't see.
export const sectionLandingPath: Record<AdminSectionId, string> = {
  dashboard: "/admin",
  mis: "/admin?view=mis",
  staff_management: "/admin/user?type=staff",
  logbook_review: "/admin/logs",
  class_section_subject_management: "/admin?view=class_section_subject_management",
  attendance_management: "/admin?view=attendance_management",
  fee_billing_management: "/admin/accounting",
  exam_result_management: "/admin?view=exam_result_management",
  class_test_management: "/admin?view=class_test_management",
  school_accounting: "/admin/accounting/accounts",
  library_management: "/admin/library",
  transportation: "/admin/transport",
  notice_announcement: "/admin?view=notice_announcement",
  school_calendar: "/admin?view=school_calendar",
  id_card_management: "/admin?view=id_card_management",
  reports: "/admin?view=reports",
  user_role_permission: "/admin/permissions",
  school_settings: "/admin?view=school_settings",
};

// Ordered list — used to pick a user's first allowed section when redirecting.
export const sectionPriority: AdminSectionId[] = [
  "dashboard",
  "fee_billing_management",
  "library_management",
  "transportation",
  "school_accounting",
  "attendance_management",
  "exam_result_management",
  "class_test_management",
  "class_section_subject_management",
  "logbook_review",
  "staff_management",
  "notice_announcement",
  "school_calendar",
  "reports",
  "id_card_management",
  "mis",
  "user_role_permission",
  "school_settings",
];

// Resolve the first section the user is allowed to enter — by permission AND,
// when a feature list is supplied, by the school's feature flags. Returns
// null if none. `enabledFeatures` is optional so existing callers that only
// have permissions (pre-feature-gating token shapes) still work.
export const resolveFirstAllowedSection = (
  permissions: string[] | undefined | null,
  enabledFeatures?: string[] | undefined | null
): AdminSectionId | null => {
  const granted = new Set(permissions ?? []);
  const enabled = enabledFeatures ? new Set(enabledFeatures) : null;

  for (const section of sectionPriority) {
    if (enabled && !enabled.has(sectionFeatures[section])) continue;
    const required = sectionPermissions[section];
    if (required.length === 0) return section;
    if (required.some((perm) => granted.has(perm))) return section;
  }
  return null;
};
