import {
  BarChart3,
  Database,
  Users,
  School,
  ClipboardList,
  Wallet,
  GraduationCap,
  Calculator,
  Library,
  Truck,
  Bell,
  CreditCard,
  FileText,
  ShieldCheck,
  Settings,
  BookOpen,
  CalendarDays,
} from "lucide-react";
import { sectionFeatures, sectionPermissions, type AdminSectionId } from "@/lib/rbac/navAccess";
import type { PermissionKey } from "@/lib/rbac/config";
import type { FeatureKey } from "@/lib/features/config";

export type AdminView =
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

export interface MenuItem {
  id: AdminView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  // Permissions required (any-of). Pulled from the central navAccess map keyed by AdminSectionId.
  permissions: PermissionKey[];
  // Feature flag gating this section for the school (see src/lib/features/config.ts).
  featureKey: FeatureKey;
  // Optional sub-heading rendered above this child when it differs from the
  // previous child's group — lets one flyout menu read as several sections
  // (e.g. Purchase / Sales / Accounting) without a third nav level.
  children?: { label: string; href: string; featureKey?: FeatureKey; group?: string }[];
}

export type NavSectionId =
  | "academics"
  | "finance"
  | "operations"
  | "communication"
  | "settings";

export const navSectionLabels: Record<NavSectionId, string> = {
  academics: "Academics",
  finance: "Finance",
  operations: "Operations",
  communication: "Communication",
  settings: "Settings",
};

// Which section each nav item belongs to in the sidebar. Order here also
// controls the section's item order within the group.
export const navSectionOrder: NavSectionId[] = [
  "academics",
  "finance",
  "operations",
  "communication",
  "settings",
];

export const itemSectionMap: Record<AdminView, NavSectionId> = {
  dashboard: "academics",
  mis: "academics",
  staff_management: "academics",
  logbook_review: "academics",
  class_section_subject_management: "academics",
  attendance_management: "academics",
  exam_result_management: "academics",
  class_test_management: "academics",
  reports: "academics",
  fee_billing_management: "finance",
  school_accounting: "finance",
  library_management: "operations",
  transportation: "operations",
  id_card_management: "operations",
  notice_announcement: "communication",
  school_calendar: "communication",
  user_role_permission: "settings",
  school_settings: "settings",
};

const buildPermissions = (section: AdminSectionId): PermissionKey[] =>
  sectionPermissions[section];

const buildFeatureKey = (section: AdminSectionId): FeatureKey => sectionFeatures[section];

export const menuItems: MenuItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: BarChart3,
    href: "/admin",
    permissions: buildPermissions("dashboard"),
    featureKey: buildFeatureKey("dashboard"),
  },
  {
    id: "mis",
    label: "MIS",
    icon: Database,
    href: "/admin?view=mis",
    permissions: buildPermissions("mis"),
    featureKey: buildFeatureKey("mis"),
  },
  {
    id: "staff_management",
    label: "Teacher/Staff Management",
    icon: Users,
    href: "/admin/user?type=staff",
    permissions: buildPermissions("staff_management"),
    featureKey: buildFeatureKey("staff_management"),
    children: [
      { label: "Teachers/Staff", href: "/admin/user?type=staff&staffView=list" },
      {
        label: "Departments",
        href: "/admin/user?type=staff&staffView=departments",
        featureKey: "staff_departments",
      },
      {
        label: "Duty Schedule",
        href: "/admin/user?type=staff&staffView=schedule",
        featureKey: "staff_duty_schedule",
      },
      {
        label: "Attendance",
        href: "/admin/user?type=staff&staffView=attendance",
        featureKey: "staff_attendance",
      },
      {
        label: "Logbook",
        href: "/admin/user?type=staff&staffView=logbook",
        featureKey: "staff_logbook_admin",
      },
      {
        label: "Homework",
        href: "/admin/user?type=staff&staffView=homework",
        featureKey: "staff_homework_admin",
      },
      {
        label: "Payroll",
        href: "/admin/user?type=staff&staffView=payroll",
        featureKey: "staff_payroll",
      },
    ],
  },
  {
    id: "logbook_review",
    label: "Logbook",
    icon: BookOpen,
    href: "/admin/user?type=staff&staffView=logbook",
    permissions: buildPermissions("logbook_review"),
    featureKey: buildFeatureKey("logbook_review"),
  },
  {
    id: "class_section_subject_management",
    label: "Class, Section, Subject Management",
    icon: School,
    href: "/admin?view=class_section_subject_management",
    permissions: buildPermissions("class_section_subject_management"),
    featureKey: buildFeatureKey("class_section_subject_management"),
  },
  {
    id: "attendance_management",
    label: "Attendance Management",
    icon: ClipboardList,
    href: "/admin?view=attendance_management",
    permissions: buildPermissions("attendance_management"),
    featureKey: buildFeatureKey("attendance_management"),
  },
  {
    id: "fee_billing_management",
    label: "Fee/Billing Management",
    icon: Wallet,
    href: "/admin/accounting",
    permissions: buildPermissions("fee_billing_management"),
    featureKey: buildFeatureKey("fee_billing_management"),
  },
  {
    id: "exam_result_management",
    label: "Exam & Result Management",
    icon: GraduationCap,
    href: "/admin/exams",
    permissions: buildPermissions("exam_result_management"),
    featureKey: buildFeatureKey("exam_result_management"),
  },
  {
    id: "class_test_management",
    label: "Class Tests",
    icon: ClipboardList,
    href: "/admin?view=class_test_management",
    permissions: buildPermissions("class_test_management"),
    featureKey: buildFeatureKey("class_test_management"),
  },
  {
    id: "school_accounting",
    label: "Accounting",
    icon: Calculator,
    href: "/admin/accounting/accounts",
    permissions: buildPermissions("school_accounting"),
    featureKey: buildFeatureKey("school_accounting"),
    children: [
      // Purchase
      { label: "Party / Contacts", href: "/admin/accounting/vendors", group: "Purchase" },
      { label: "New Purchase Entry", href: "/admin/accounting/purchase-bills/new", group: "Purchase" },
      { label: "Purchase Invoices", href: "/admin/accounting/purchase-bills", group: "Purchase" },
      { label: "Expenses", href: "/admin/accounting/expenses", group: "Purchase" },
      { label: "Supplier Payments", href: "/admin/accounting/supplier-payments", group: "Purchase" },

      // Sales
      { label: "Sales to Students", href: "/admin/accounting", group: "Sales" },
      { label: "Refunds", href: "/admin/accounting/refunds", group: "Sales" },
      { label: "Bad Debt Write-offs", href: "/admin/accounting/write-offs", group: "Sales" },
      { label: "Dharauti", href: "/admin/accounting/dharauti", group: "Sales" },

      // Accounting
      { label: "Chart of Accounts", href: "/admin/accounting/accounts", group: "Accounting" },
      { label: "Journal Entries", href: "/admin/accounting/journals", group: "Accounting" },
      { label: "Trial Balance", href: "/admin/accounting/trial-balance", group: "Accounting" },
      { label: "Profit & Loss", href: "/admin/accounting/profit-loss", group: "Accounting" },
      { label: "Balance Sheet", href: "/admin/accounting/balance-sheet", group: "Accounting" },
      {
        label: "Student Receivables",
        href: "/admin/accounting/parties/STUDENT",
        group: "Accounting",
      },
      { label: "Vendor Payables", href: "/admin/accounting/parties/VENDOR", group: "Accounting" },
      { label: "Staff Accounts", href: "/admin/accounting/parties/STAFF", group: "Accounting" },
      { label: "Assets", href: "/admin/accounting/assets", group: "Accounting" },
      { label: "Inventory", href: "/admin/accounting/inventory", group: "Accounting" },
    ],
  },
  {
    id: "library_management",
    label: "Library Management",
    icon: Library,
    href: "/admin/library",
    permissions: buildPermissions("library_management"),
    featureKey: buildFeatureKey("library_management"),
  },
  {
    id: "transportation",
    label: "Transportation",
    icon: Truck,
    href: "/admin/transport",
    permissions: buildPermissions("transportation"),
    featureKey: buildFeatureKey("transportation"),
  },
  {
    id: "notice_announcement",
    label: "Notice/Announcement",
    icon: Bell,
    href: "/admin?view=notice_announcement",
    permissions: buildPermissions("notice_announcement"),
    featureKey: buildFeatureKey("notice_announcement"),
  },
  {
    id: "school_calendar",
    label: "School Calendar",
    icon: CalendarDays,
    href: "/admin?view=school_calendar",
    permissions: buildPermissions("school_calendar"),
    featureKey: buildFeatureKey("school_calendar"),
  },
  {
    id: "id_card_management",
    label: "ID Card management",
    icon: CreditCard,
    href: "/admin?view=id_card_management",
    permissions: buildPermissions("id_card_management"),
    featureKey: buildFeatureKey("id_card_management"),
  },
  {
    id: "reports",
    label: "Reports",
    icon: FileText,
    href: "/admin?view=reports",
    permissions: buildPermissions("reports"),
    featureKey: buildFeatureKey("reports"),
  },
  {
    id: "user_role_permission",
    label: "Roles & Permissions",
    icon: ShieldCheck,
    href: "/admin/permissions",
    permissions: buildPermissions("user_role_permission"),
    featureKey: buildFeatureKey("user_role_permission"),
  },
  {
    id: "school_settings",
    label: "School Settings",
    icon: Settings,
    href: "/admin?view=school_settings",
    permissions: buildPermissions("school_settings"),
    featureKey: buildFeatureKey("school_settings"),
  },
];

export interface NavSectionGroup {
  id: NavSectionId;
  label: string;
  items: MenuItem[];
}

// Groups a (permission/feature-filtered) list of menu items into ordered
// sections for sidebar rendering. Sections with no visible items are omitted.
export function groupMenuItemsBySection(items: MenuItem[]): NavSectionGroup[] {
  const bySection = new Map<NavSectionId, MenuItem[]>();
  for (const item of items) {
    const sectionId = itemSectionMap[item.id];
    const bucket = bySection.get(sectionId);
    if (bucket) bucket.push(item);
    else bySection.set(sectionId, [item]);
  }
  return navSectionOrder
    .filter((id) => bySection.has(id))
    .map((id) => ({ id, label: navSectionLabels[id], items: bySection.get(id)! }));
}
