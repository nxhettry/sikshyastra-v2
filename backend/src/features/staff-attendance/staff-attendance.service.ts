import {
  staffAttendanceRepository,
  StaffAttendanceRecord,
  StaffUserLite,
} from "./staff-attendance.repo";
import {
  BulkMarkStaffAttendanceDto,
  MarkStaffAttendanceDto,
  ResolveStaffAttendanceDto,
  StaffAttendanceStatus,
} from "./staff-attendance.dto";
import {
  AttendanceLogLite,
  buildReconciledRow,
  DAY_MS,
  enumerateDateStrings,
  parseDateOnly as parseDateOnlyOrNull,
  ReconciledAttendanceRow,
  toDateOnlyString,
} from "../attendance/reconciliation";
import { toNepalDateString } from "../../lib/nepal-time";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

const createServiceError = (
  message: string,
  statusCode: number,
  details?: unknown,
): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

export type StaffAttendanceRow = ReconciledAttendanceRow<StaffAttendanceStatus> & {
  fullname: string;
  departmentId: string | null;
};

const parseDateOnly = (value: string, fieldName: string): Date => {
  const date = parseDateOnlyOrNull(value);
  if (!date) {
    throw createServiceError(`Invalid ${fieldName} format, expected YYYY-MM-DD`, 400);
  }
  return date;
};

// Statuses that imply the staff member was on campus — used to decide
// whether a manual entry disagrees with that day's biometric logs.
const EXPECTED_PRESENT_STATUSES = new Set<StaffAttendanceStatus>(["present", "late", "halfday"]);

const MAX_RANGE_DAYS = 366;

const groupByUserAndDate = <T extends { userId: string }>(
  items: T[],
  dateOf: (item: T) => string,
): Map<string, T[]> => {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = `${item.userId}|${dateOf(item)}`;
    const existing = map.get(key);
    if (existing) {
      existing.push(item);
    } else {
      map.set(key, [item]);
    }
  }
  return map;
};

class StaffAttendanceService {
  // Reconciliation happens here on every read, not as a stored/background
  // step — see the StaffAttendance model comment and reconciliation.ts.
  private buildRow(
    user: StaffUserLite,
    dateInput: string,
    record: StaffAttendanceRecord | undefined,
    logs: AttendanceLogLite[] | undefined,
  ): StaffAttendanceRow {
    return {
      ...buildReconciledRow(user.id, dateInput, record, logs, EXPECTED_PRESENT_STATUSES),
      fullname: user.fullname,
      departmentId: user.departmentId,
    };
  }

  async listForDate(dateInput: string, departmentId?: string): Promise<StaffAttendanceRow[]> {
    const date = parseDateOnly(dateInput, "date");
    const dayEnd = new Date(date.getTime() + DAY_MS);

    const staffUsers = await staffAttendanceRepository.findActiveStaffUsers(departmentId);
    if (staffUsers.length === 0) {
      return [];
    }

    const userIds = staffUsers.map((user) => user.id);

    const [manualRecords, attendanceLogs] = await Promise.all([
      staffAttendanceRepository.findStaffAttendanceForDate(userIds, date),
      staffAttendanceRepository.findAttendanceLogsForUsersOnDate(userIds, date, dayEnd),
    ]);

    const manualByUserId = new Map(manualRecords.map((record) => [record.userId, record]));
    const logsByUserId = new Map<string, AttendanceLogLite[]>();
    for (const log of attendanceLogs) {
      const existing = logsByUserId.get(log.userId);
      if (existing) {
        existing.push(log);
      } else {
        logsByUserId.set(log.userId, [log]);
      }
    }

    return staffUsers.map((user) =>
      this.buildRow(user, dateInput, manualByUserId.get(user.id), logsByUserId.get(user.id)),
    );
  }

  // Flat rows across every date in [startDateInput, endDateInput] for either
  // one staff member (userId) or a department — used by the monthly calendar
  // views, which need per-day reconciled status rather than raw biometric logs.
  async listForRange(
    startDateInput: string,
    endDateInput: string,
    departmentId?: string,
    userId?: string,
  ): Promise<StaffAttendanceRow[]> {
    const startDate = parseDateOnly(startDateInput, "startDate");
    const endDate = parseDateOnly(endDateInput, "endDate");
    if (endDate.getTime() < startDate.getTime()) {
      throw createServiceError("endDate must not be before startDate", 400);
    }

    const rangeEndExclusive = new Date(endDate.getTime() + DAY_MS);
    const dateStrings = enumerateDateStrings(startDate, rangeEndExclusive);
    if (dateStrings.length > MAX_RANGE_DAYS) {
      throw createServiceError(`Range cannot exceed ${MAX_RANGE_DAYS} days`, 400);
    }

    const staffUsers = await staffAttendanceRepository.findActiveStaffUsers(
      departmentId,
      userId ? [userId] : undefined,
    );
    if (staffUsers.length === 0) {
      return [];
    }

    const userIds = staffUsers.map((user) => user.id);

    const [manualRecords, attendanceLogs] = await Promise.all([
      staffAttendanceRepository.findStaffAttendanceForRange(userIds, startDate, rangeEndExclusive),
      staffAttendanceRepository.findAttendanceLogsForUsersInRange(userIds, startDate, rangeEndExclusive),
    ]);

    const manualByUserDate = groupByUserAndDate(manualRecords, (record) => toDateOnlyString(record.date));
    const logsByUserDate = groupByUserAndDate(attendanceLogs, (log) => toNepalDateString(log.timestamp));

    const rows: StaffAttendanceRow[] = [];
    for (const user of staffUsers) {
      for (const dateString of dateStrings) {
        const key = `${user.id}|${dateString}`;
        rows.push(
          this.buildRow(
            user,
            dateString,
            manualByUserDate.get(key)?.[0],
            logsByUserDate.get(key) as AttendanceLogLite[] | undefined,
          ),
        );
      }
    }

    return rows;
  }

  async mark(data: MarkStaffAttendanceDto, markedByUserId: string): Promise<StaffAttendanceRow> {
    const date = parseDateOnly(data.date, "date");

    const staffUsers = await staffAttendanceRepository.findActiveStaffUsers(undefined, [data.userId]);
    const user = staffUsers[0];
    if (!user) {
      throw createServiceError("Staff member not found", 404);
    }

    const record = await staffAttendanceRepository.upsertManual(
      data.userId,
      date,
      data.status,
      data.note,
      markedByUserId,
    );

    const dayEnd = new Date(date.getTime() + DAY_MS);
    const logs = await staffAttendanceRepository.findAttendanceLogsForUsersOnDate(
      [data.userId],
      date,
      dayEnd,
    );

    return this.buildRow(user, data.date, record, logs);
  }

  async bulkMark(data: BulkMarkStaffAttendanceDto, markedByUserId: string) {
    const date = parseDateOnly(data.date, "date");
    const staffUsers = await staffAttendanceRepository.findActiveStaffUsers(
      data.departmentId,
      data.userIds,
    );

    if (staffUsers.length === 0) {
      return { marked: 0 };
    }

    await Promise.all(
      staffUsers.map((user) =>
        staffAttendanceRepository.upsertManual(user.id, date, data.status, undefined, markedByUserId),
      ),
    );

    return { marked: staffUsers.length };
  }

  async resolve(
    id: string,
    data: ResolveStaffAttendanceDto,
    resolvedByUserId: string,
  ): Promise<StaffAttendanceRow> {
    const existing = await staffAttendanceRepository.findById(id);
    if (!existing) {
      throw createServiceError("Attendance record not found", 404);
    }

    const updated = await staffAttendanceRepository.resolveById(id, data.status, resolvedByUserId);

    const staffUsers = await staffAttendanceRepository.findActiveStaffUsers(undefined, [updated.userId]);
    const user = staffUsers[0];
    if (!user) {
      throw createServiceError("Staff member not found", 404);
    }

    const dateInput = toDateOnlyString(updated.date);
    const logs = await staffAttendanceRepository.findAttendanceLogsForUsersOnDate(
      [updated.userId],
      updated.date,
      new Date(updated.date.getTime() + DAY_MS),
    );

    return this.buildRow(user, dateInput, updated, logs);
  }
}

export { createServiceError };
export const staffAttendanceService = new StaffAttendanceService();
