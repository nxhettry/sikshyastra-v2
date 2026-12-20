/**
 * Status badge vocabulary (design brief §1.1). A status maps to one tone; the badge label comes
 * from `status.<key>` in the message catalogues.
 */

export const STATUS_TONES = ["success", "warning", "neutral", "locked", "danger", "info", "void"] as const;
export type StatusTone = (typeof STATUS_TONES)[number];

export const STATUS_TONE = {
  active: "success",
  present: "success",
  paid: "success",
  verified: "success",
  published: "success",
  pending: "warning",
  submitted: "warning",
  partial: "warning",
  dueSoon: "warning",
  draft: "neutral",
  planned: "neutral",
  locked: "locked",
  overdue: "danger",
  absent: "danger",
  failed: "danger",
  nq: "danger",
  rejected: "danger",
  leave: "info",
  excused: "info",
  deferred: "info",
  withdrawn: "void",
  dropped: "void",
  voided: "void",
} as const satisfies Record<string, StatusTone>;

export type StatusKey = keyof typeof STATUS_TONE;

export const STATUS_KEYS = Object.keys(STATUS_TONE) as StatusKey[];

export const isStatusKey = (value: unknown): value is StatusKey => typeof value === "string" && Object.hasOwn(STATUS_TONE, value);

export const statusTone = (key: StatusKey): StatusTone => STATUS_TONE[key];
