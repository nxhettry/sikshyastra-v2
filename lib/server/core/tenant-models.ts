import "server-only";

/**
 * Models with a required `school_id`. Inside a school context every query on them is filtered
 * to that school and every write is stamped with it. `test/core/tenant-models.test.ts` checks
 * this list against prisma/schema.prisma, so a new school-owned model cannot be forgotten.
 */
export const SCHOOL_MODELS = new Set<string>([
  "SchoolDomain",
  "SchoolModule",
  "PlatformInvoice",
  "SupportSession",
  "SchoolSettings",
  "File",
  "ActivityLog",
  "IdempotencyKey",
  "NumberSequence",
  "NumberFormat",
  "Notification",
  "NotificationRead",
  "ImportBatch",
  "ImportRow",
  "PrintPreference",
  "UserChangelogRead",
  "SetupChecklist",
  "User",
  "Session",
  "OneTimeCode",
  "Role",
  "RolePermission",
  "UserRole",
  "PushSubscription",
  "UserNotificationPref",
]);

/**
 * Models whose `school_id` is optional: null rows belong to the platform. A school sees and writes
 * only its own rows, except platform defaults it may read (`readsGlobal`).
 */
export const SHARED_MODELS = new Map<string, { readsGlobal: boolean }>([
  ["Job", { readsGlobal: false }],
  ["LoginAttempt", { readsGlobal: false }],
  ["NotificationTemplate", { readsGlobal: true }],
  ["PlatformActivityLog", { readsGlobal: false }],
]);
