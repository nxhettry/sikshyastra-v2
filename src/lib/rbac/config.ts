export const USER_ROLES = [
  "principal",
  "admin",
  "viceprincipal",
  "coordinator",
  "teacher",
  "accountant",
  "librarian",
  "student",
  "parent",
  "director",
  "manager",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

// Roles that teach classes: routine teacher pickers and exam marks-entry
// assignments accept only these.
export const TEACHING_ROLES: UserRole[] = ["teacher", "coordinator", "viceprincipal", "principal"];

export const APP_SURFACES = ["web", "mobile"] as const;

export type AppSurface = (typeof APP_SURFACES)[number];

export const permissionCatalog = {
  "dashboard:view": {
    label: "View Dashboard",
    description: "Access the main dashboard and high-level widgets.",
    surfaces: ["web", "mobile"],
  },
  "users:manage": {
    label: "Manage Users",
    description: "Create, update, activate, and deactivate users.",
    surfaces: ["web"],
  },
  "roles:manage": {
    label: "Manage Roles & Permissions",
    description: "Configure role-wise permissions and app access rules.",
    surfaces: ["web"],
  },
  "roles:view": {
    label: "View Roles & Permissions",
    description: "View role-wise permissions and app access rules (read-only).",
    surfaces: ["web"],
  },
  "classes:manage": {
    label: "Manage Classes & Sections",
    description: "Create/update classes and section structures.",
    surfaces: ["web"],
  },
  "subjects:manage": {
    label: "Manage Subjects",
    description: "Create/update subjects for classes or sections.",
    surfaces: ["web"],
  },
  "syllabi:manage": {
    label: "Manage Syllabus",
    description: "Create/update syllabus structure and curriculum topics.",
    surfaces: ["web"],
  },
  "attendance:view_own": {
    label: "View Own Attendance",
    description: "View attendance records for own user or linked ward.",
    surfaces: ["web", "mobile"],
  },
  "attendance:view_all": {
    label: "View All Attendance",
    description: "View attendance reports for classes and staff.",
    surfaces: ["web"],
  },
  "attendance:manage": {
    label: "Manage Attendance",
    description: "Create or edit attendance logs and records.",
    surfaces: ["web"],
  },
  "attendance:devices": {
    label: "Manage Biometric Devices",
    description: "Link biometric device IDs to students and staff.",
    surfaces: ["web"],
  },
  "fees:view_own": {
    label: "View Own Fees",
    description: "View fee dues and paid status for own account/ward.",
    surfaces: ["web", "mobile"],
  },
  "fees:manage": {
    label: "Manage Fees",
    description: "Collect fees, post payments, and manage due notices.",
    surfaces: ["web"],
  },
  "ledger:view_own": {
    label: "View Own Ledger",
    description: "View personal fee ledger and payment history.",
    surfaces: ["web", "mobile"],
  },
  "ledger:manage": {
    label: "Manage Ledgers",
    description: "Create and update student payment ledgers.",
    surfaces: ["web"],
  },
  "syllabus:view": {
    label: "View Syllabus",
    description: "View class/subject syllabus and planned topics.",
    surfaces: ["web", "mobile"],
  },
  "course_completion:view_own": {
    label: "View Course Completion",
    description: "View own class/subject course completion progress.",
    surfaces: ["web", "mobile"],
  },
  "course_completion:manage": {
    label: "Manage Course Completion",
    description: "Update course completion and progress tracking.",
    surfaces: ["web"],
  },
  "notices:view": {
    label: "View Notices",
    description: "View school notices and announcements.",
    surfaces: ["web", "mobile"],
  },
  "notices:manage": {
    label: "Manage Notices",
    description: "Create, update, pin, and publish notices.",
    surfaces: ["web"],
  },
  "results:view_own": {
    label: "View Own Results",
    description: "View exam results for own account/ward.",
    surfaces: ["web", "mobile"],
  },
  "results:manage": {
    label: "Manage Results",
    description: "Enter marks, publish results, and generate reports.",
    surfaces: ["web"],
  },
  "results:enter": {
    label: "Enter Results",
    description: "Enter marks for assigned exams, classes, and subjects.",
    surfaces: ["web"],
  },
  "results:review": {
    label: "Review Results",
    description: "Review and approve submitted result entries.",
    surfaces: ["web"],
  },
  "results:publish": {
    label: "Publish Results",
    description: "Publish and lock final results.",
    surfaces: ["web"],
  },
  "exams:view": {
    label: "View Exams",
    description: "View exam schedules, routines, and result statuses.",
    surfaces: ["web"],
  },
  "exams:manage": {
    label: "Manage Exams",
    description: "Create, schedule, and finalize exams.",
    surfaces: ["web"],
  },
  "class_tests:view": {
    label: "View Class Tests",
    description: "View class tests and results across the school.",
    surfaces: ["web"],
  },
  "class_tests:view_own": {
    label: "View Own Class Test Results",
    description: "View class test results for own account/ward.",
    surfaces: ["web", "mobile"],
  },
  "class_tests:manage": {
    label: "Manage Class Tests",
    description: "Create, edit, and delete class tests.",
    surfaces: ["web"],
  },
  "class_tests:enter_marks": {
    label: "Enter Class Test Marks",
    description: "Enter and publish marks for own class tests.",
    surfaces: ["web"],
  },
  "homework:view_own": {
    label: "View Homework",
    description: "View homework assigned for own class/ward.",
    surfaces: ["web", "mobile"],
  },
  "homework:manage": {
    label: "Manage Homework",
    description: "Create, assign, and track homework submission status.",
    surfaces: ["web", "mobile"],
  },
  "public:view": {
    label: "View Public Posts",
    description: "View content publicly posted in the application.",
    surfaces: ["web", "mobile"],
  },
  "schedule:view_own": {
    label: "View Own Schedule",
    description: "View own duty timetable and class schedule.",
    surfaces: ["web", "mobile"],
  },
  "schedule:manage": {
    label: "Manage Schedules",
    description: "Create or update duty schedules and routines.",
    surfaces: ["web"],
  },
  "students:view_basic": {
    label: "View Student Basics",
    description: "View basic student profile for assigned classes.",
    surfaces: ["web", "mobile"],
  },
  "library:view": {
    label: "View Library",
    description: "Browse the library catalogue, stats, and transactions (read-only).",
    surfaces: ["web"],
  },
  "library:books:manage": {
    label: "Manage Library Books",
    description: "Create, update, delete books, categories, and barcodes.",
    surfaces: ["web"],
  },
  "library:transactions:manage": {
    label: "Manage Library Transactions",
    description: "Issue and return books, mark lost/damaged, collect library fines.",
    surfaces: ["web"],
  },
  "library:settings:manage": {
    label: "Manage Library Settings",
    description: "Configure library rules: loan duration, fine rates, replacement defaults.",
    surfaces: ["web"],
  },
  "finance:manage": {
    label: "Manage Finance",
    description: "Manage accounting records, dues, and financial reports.",
    surfaces: ["web"],
  },
  "payroll:view": {
    label: "View Payroll",
    description: "View staff salary, payable balances, advances, and loans.",
    surfaces: ["web"],
  },
  "payroll:manage": {
    label: "Manage Payroll",
    description: "Run salary accrual and payment, and record bonuses, advances, and loans.",
    surfaces: ["web"],
  },
  "fee_structure:manage": {
    label: "Manage Fee Structure",
    description: "Configure class-wise and term-wise fee structures.",
    surfaces: ["web"],
  },
  "receipts:manage": {
    label: "Manage Receipts",
    description: "Generate and print fee/payment receipts.",
    surfaces: ["web"],
  },
  "accounting:fee_rules:view": {
    label: "View Fee Rules",
    description: "View configured fee rules and templates.",
    surfaces: ["web"],
  },
  "accounting:fee_rules:manage": {
    label: "Manage Fee Rules",
    description: "Create or edit fee rules used when admitting students.",
    surfaces: ["web"],
  },
  "accounting:students:view": {
    label: "View Student Accounting",
    description: "View admissions, ledgers, and dues for students.",
    surfaces: ["web"],
  },
  "accounting:admissions:create": {
    label: "Create Admissions",
    description: "Admit pending students and post opening fee charges.",
    surfaces: ["web"],
  },
  "accounting:scholarships:view": {
    label: "View Scholarships",
    description: "View scholarship schemes and the scholarships awarded to students.",
    surfaces: ["web"],
  },
  "accounting:scholarships:manage": {
    label: "Manage Scholarships",
    description: "Create scholarship schemes and award, re-date or revoke student scholarships.",
    surfaces: ["web"],
  },
  "accounting:collections:create": {
    label: "Collect Fee Payments",
    description: "Record payments against student ledgers and print receipts.",
    surfaces: ["web"],
  },
  "accounting:collections:void": {
    label: "Void Fee Collections",
    description: "Reverse a mistaken fee collection receipt — charges, discount, payment, and its GL entries.",
    surfaces: ["web"],
  },
  "accounting:credit_notes:manage": {
    label: "Issue Credit Notes",
    description: "Issue manual credit notes that reduce a student's billed fees.",
    surfaces: ["web"],
  },
  "accounting:refunds:manage": {
    label: "Refund Advance Credit",
    description: "Pay a student's advance credit back in cash or by bank.",
    surfaces: ["web"],
  },
  "accounting:settings:manage": {
    label: "Manage Accounting Settings",
    description: "Configure ledger templates, GL mappings, and accounting defaults.",
    surfaces: ["web"],
  },
  "accounting:dharauti:view": {
    label: "View Dharauti",
    description: "View student dharauti (security deposit) balances and transaction history.",
    surfaces: ["web"],
  },
  "accounting:dharauti:manage": {
    label: "Manage Dharauti",
    description: "Deposit, settle against dues, forfeit, or refund a student's dharauti balance.",
    surfaces: ["web"],
  },
  "accounting:dharauti:void": {
    label: "Void Dharauti Entries",
    description: "Reverse a mistaken dharauti deposit entry and its GL postings.",
    surfaces: ["web"],
  },
  "students:promote": {
    label: "Promote Students",
    description: "Run bulk promotion or graduation of students across academic years.",
    surfaces: ["web"],
  },
  "students:promote:reverse": {
    label: "Reverse Promotion",
    description: "Undo a student promotion: voids carry-forward entries and restores the previous admission.",
    surfaces: ["web"],
  },
  "transport:view": {
    label: "View Transport",
    description: "View transport routes, vehicles, staff and subscriptions (read-only).",
    surfaces: ["web"],
  },
  "transport:locations:manage": {
    label: "Manage Transport Locations",
    description: "Create or edit pickup/drop locations used in routes.",
    surfaces: ["web"],
  },
  "transport:routes:manage": {
    label: "Manage Transport Routes",
    description: "Create routes, intermediate stops, and the fare matrix.",
    surfaces: ["web"],
  },
  "transport:vehicles:manage": {
    label: "Manage Transport Vehicles",
    description: "Register vehicles and track insurance/permit/pollution expiry.",
    surfaces: ["web"],
  },
  "transport:staff:manage": {
    label: "Manage Transport Staff",
    description: "Create driver/conductor records, link to User accounts, and assign vehicles.",
    surfaces: ["web"],
  },
  "transport:subscriptions:manage": {
    label: "Manage Transport Subscriptions",
    description: "Subscribe or unsubscribe students from routes.",
    surfaces: ["web"],
  },
  "transport:billing:run": {
    label: "Run Transport Billing",
    description: "Post monthly transport fees to active subscriptions.",
    surfaces: ["web"],
  },
  "schedule:view": {
    label: "View Schedule",
    description: "View duty/class schedules across the school.",
    surfaces: ["web"],
  },
  "schedule:view_classes": {
    label: "View All Class Routines",
    description: "View every class routine and exam routine from the app.",
    surfaces: ["mobile"],
  },
} as const satisfies Record<
  string,
  {
    label: string;
    description: string;
    surfaces: AppSurface[];
  }
>;

export type PermissionKey = keyof typeof permissionCatalog;

export const PERMISSION_KEYS = Object.keys(permissionCatalog) as PermissionKey[];

const allPermissions = [...PERMISSION_KEYS] as PermissionKey[];

export const defaultRolePermissions: Record<UserRole, PermissionKey[]> = {
  principal: allPermissions,
  admin: allPermissions.filter((permission) => permission !== "roles:manage"),
  viceprincipal: [
    "dashboard:view",
    "users:manage",
    "classes:manage",
    "subjects:manage",
    "syllabi:manage",
    "attendance:view_all",
    "attendance:manage",
    "notices:view",
    "notices:manage",
    "results:manage",
    "results:review",
    "results:publish",
    "exams:view",
    "exams:manage",
    "class_tests:view",
    "class_tests:manage",
    "schedule:view",
    "schedule:manage",
    "schedule:view_classes",
    "students:view_basic",
    "syllabus:view",
    "course_completion:manage",
    "library:view",
    "transport:view",
    "accounting:students:view",
    "accounting:scholarships:view",
    "public:view",
  ],
  coordinator: [
    "dashboard:view",
    "classes:manage",
    "subjects:manage",
    "syllabi:manage",
    "attendance:view_all",
    "attendance:manage",
    "attendance:devices",
    "notices:view",
    "notices:manage",
    "results:manage",
    "results:review",
    "results:publish",
    "exams:view",
    "exams:manage",
    "class_tests:view",
    "class_tests:manage",
    "schedule:view",
    "schedule:manage",
    "schedule:view_classes",
    "students:view_basic",
    "syllabus:view",
    "course_completion:manage",
    "homework:manage",
    "library:view",
    "public:view",
  ],
  teacher: [
    "dashboard:view",
    "attendance:view_own",
    "syllabus:view",
    "course_completion:manage",
    "notices:view",
    "results:enter",
    "exams:view",
    "class_tests:manage",
    "class_tests:enter_marks",
    "homework:manage",
    "public:view",
    "schedule:view_own",
    "schedule:view_classes",
    "students:view_basic",
    "library:view",
  ],
  accountant: [
    "dashboard:view",
    "fees:manage",
    "ledger:manage",
    "finance:manage",
    "payroll:view",
    "payroll:manage",
    "fee_structure:manage",
    "receipts:manage",
    "accounting:fee_rules:view",
    "accounting:fee_rules:manage",
    "accounting:students:view",
    "accounting:admissions:create",
    "accounting:scholarships:view",
    "accounting:scholarships:manage",
    "accounting:collections:create",
    "accounting:collections:void",
    "accounting:credit_notes:manage",
    "accounting:refunds:manage",
    "accounting:settings:manage",
    "accounting:dharauti:view",
    "accounting:dharauti:manage",
    "accounting:dharauti:void",
    "students:promote",
    "transport:view",
    "transport:subscriptions:manage",
    "transport:billing:run",
    "notices:view",
    "notices:manage",
    "public:view",
  ],
  librarian: [
    "dashboard:view",
    "library:view",
    "library:books:manage",
    "library:transactions:manage",
    "library:settings:manage",
    "notices:view",
    "public:view",
  ],
  student: [
    "dashboard:view",
    "attendance:view_own",
    "fees:view_own",
    "ledger:view_own",
    "syllabus:view",
    "course_completion:view_own",
    "notices:view",
    "results:view_own",
    "class_tests:view_own",
    "homework:view_own",
    "schedule:view_own",
    "public:view",
  ],
  parent: [
    "dashboard:view",
    "attendance:view_own",
    "fees:view_own",
    "ledger:view_own",
    "syllabus:view",
    "course_completion:view_own",
    "notices:view",
    "results:view_own",
    "class_tests:view_own",
    "homework:view_own",
    "schedule:view_own",
    "public:view",
  ],
  director: [
    "dashboard:view",
    "roles:view",
    "attendance:view_own",
    "attendance:view_all",
    "fees:view_own",
    "ledger:view_own",
    "syllabus:view",
    "course_completion:view_own",
    "notices:view",
    "results:view_own",
    "exams:view",
    "class_tests:view",
    "homework:view_own",
    "public:view",
    "schedule:view_own",
    "schedule:view",
    "students:view_basic",
    "library:view",
    "payroll:view",
    "accounting:fee_rules:view",
    "accounting:students:view",
    "accounting:dharauti:view",
    "transport:view",
  ],
  manager: [
    "dashboard:view",
    "roles:view",
    "attendance:view_own",
    "attendance:view_all",
    "fees:view_own",
    "ledger:view_own",
    "syllabus:view",
    "course_completion:view_own",
    "notices:view",
    "results:view_own",
    "exams:view",
    "class_tests:view",
    "homework:view_own",
    "public:view",
    "schedule:view_own",
    "schedule:view",
    "students:view_basic",
    "library:view",
    "payroll:view",
    "accounting:fee_rules:view",
    "accounting:students:view",
    "accounting:dharauti:view",
    "transport:view",
  ],
};

export const defaultRoleAppAccess: Record<UserRole, AppSurface[]> = {
  // Teaching-capable leadership lands on the PWA first (to fill logbooks/grading)
  // and crosses into the admin panel via an in-app button.
  principal: ["web", "mobile"],
  admin: ["web"],
  viceprincipal: ["web", "mobile"],
  coordinator: ["web", "mobile"],
  // Teacher is mobile-only — the PWA is their entire surface.
  teacher: ["mobile"],
  accountant: ["web"],
  librarian: ["web"],
  student: ["mobile"],
  parent: ["mobile"],
  director: ["web", "mobile"],
  manager: ["web", "mobile"],
};

export const adminPanelRoles: UserRole[] = [
  "principal",
  "admin",
  "viceprincipal",
  "coordinator",
  "accountant",
  "librarian",
  "director",
  "manager",
];

export const isKnownRole = (role: string): role is UserRole => {
  return (USER_ROLES as readonly string[]).includes(role);
};

export const isPermissionKey = (
  permission: string
): permission is PermissionKey => {
  return (PERMISSION_KEYS as readonly string[]).includes(permission);
};

export const isAppSurface = (surface: string): surface is AppSurface => {
  return (APP_SURFACES as readonly string[]).includes(surface);
};

export const getDefaultPermissionsForRole = (role: UserRole): PermissionKey[] => {
  return [...defaultRolePermissions[role]];
};

export const getDefaultAppAccessForRole = (role: UserRole): AppSurface[] => {
  return [...defaultRoleAppAccess[role]];
};

export const canAccessAdminPanel = (role: string): boolean => {
  return isKnownRole(role) && adminPanelRoles.includes(role);
};

// Resolves the app surfaces a user actually has, preferring an explicit
// per-user override (e.g. from the JWT/user record) over the role default.
export const resolveEffectiveAppAccess = (
  role: string,
  appAccess?: string[] | null
): AppSurface[] => {
  const normalized = Array.isArray(appAccess)
    ? appAccess
        .map((surface) => (typeof surface === "string" ? surface.trim().toLowerCase() : ""))
        .filter(isAppSurface)
    : [];

  if (normalized.length > 0) {
    return normalized;
  }

  return isKnownRole(role) ? getDefaultAppAccessForRole(role) : [];
};

export const canAccessSurface = (
  role: string,
  surface: AppSurface,
  appAccess?: string[] | null
): boolean => resolveEffectiveAppAccess(role, appAccess).includes(surface);

// True for roles that land on the mobile PWA by default but also carry the
// admin panel — principal/viceprincipal/coordinator today. Used to decide
// whether a wide viewport should bounce the user to /admin instead.
export const hasDualAppAccess = (
  role: string,
  appAccess?: string[] | null
): boolean =>
  canAccessSurface(role, "web", appAccess) &&
  canAccessSurface(role, "mobile", appAccess);
