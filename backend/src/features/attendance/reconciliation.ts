// Shared "manual attendance reconciled against biometric logs" model used by
// both staff-attendance and student-attendance: a day's status is either an
// admin-entered "manual" row (re-compared against that day's biometric
// AttendanceLog rows on every read) or, when an admin already resolved a
// manual/biometric disagreement, a "reconciled" row trusted as-is. A day with
// only biometric logs and no manual row is synthesized as "present" without
// being persisted. "biometric" as a `source` value is therefore never stored
// — it only ever appears on a row built here.

export type AttendanceSource = "manual" | "biometric" | "reconciled";

export interface AttendanceLogLite {
  userId: string;
  timestamp: Date;
  status: "CheckIn" | "CheckOut";
}

export interface ManualAttendanceRecord {
  id: string;
  userId: string;
  date: Date;
  status: string;
  source: string;
  note: string | null;
}

export interface ReconciledAttendanceRow<TStatus extends string> {
  id: string | null;
  userId: string;
  date: string;
  status: TStatus | "needs_review" | null;
  manualStatus: TStatus | null;
  source: AttendanceSource | null;
  note: string | null;
  biometricCheckIn: string | null;
  biometricCheckOut: string | null;
}

export const DAY_MS = 24 * 60 * 60 * 1000;

export const parseDateOnly = (value: string): Date | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const toDateOnlyString = (date: Date) => date.toISOString().split("T")[0];

export const enumerateDateStrings = (start: Date, endExclusive: Date): string[] => {
  const dates: string[] = [];
  for (let time = start.getTime(); time < endExclusive.getTime(); time += DAY_MS) {
    dates.push(toDateOnlyString(new Date(time)));
  }
  return dates;
};

// A last punch closer than this to the first is a repeat punch, not a
// check-out.
export const MIN_SESSION_MS = 30 * 60 * 1000;

// Most users only punch and never press the device's in/out keys, so the
// stored status is ignored: first punch of the day = check-in, last punch =
// check-out when it is far enough from the first.
export function pairFirstLastPunch(logs: AttendanceLogLite[]): { checkIn: Date | null; checkOut: Date | null } {
  if (logs.length === 0) {
    return { checkIn: null, checkOut: null };
  }

  let first = logs[0].timestamp;
  let last = logs[0].timestamp;
  for (const log of logs) {
    if (log.timestamp < first) first = log.timestamp;
    if (log.timestamp > last) last = log.timestamp;
  }

  return {
    checkIn: first,
    checkOut: last.getTime() - first.getTime() >= MIN_SESSION_MS ? last : null,
  };
}

export function buildReconciledRow<TStatus extends string>(
  userId: string,
  dateInput: string,
  record: ManualAttendanceRecord | undefined,
  logs: AttendanceLogLite[] | undefined,
  expectedPresentStatuses: ReadonlySet<TStatus>,
): ReconciledAttendanceRow<TStatus> {
  const dayLogs = logs || [];
  const hasBiometricActivity = dayLogs.length > 0;
  const { checkIn: biometricCheckIn, checkOut: biometricCheckOut } = pairFirstLastPunch(dayLogs);

  const base = {
    userId,
    date: dateInput,
    biometricCheckIn: biometricCheckIn ? biometricCheckIn.toISOString() : null,
    biometricCheckOut: biometricCheckOut ? biometricCheckOut.toISOString() : null,
  };

  if (!record) {
    if (hasBiometricActivity) {
      return { ...base, id: null, status: "present" as TStatus, manualStatus: null, source: "biometric", note: null };
    }

    return { ...base, id: null, status: null, manualStatus: null, source: null, note: null };
  }

  const manualStatus = record.status as TStatus;

  if (record.source !== "manual") {
    return { ...base, id: record.id, status: manualStatus, manualStatus, source: "reconciled", note: record.note };
  }

  const conflicts =
    manualStatus !== ("leave" as TStatus) &&
    ((expectedPresentStatuses.has(manualStatus) && !hasBiometricActivity) ||
      (manualStatus === ("absent" as TStatus) && hasBiometricActivity));

  return {
    ...base,
    id: record.id,
    status: conflicts ? "needs_review" : manualStatus,
    manualStatus,
    source: "manual",
    note: record.note,
  };
}
