import {
  studentAttendanceRepository,
  StudentAttendanceRecord,
  StudentUserLite,
} from "./student-attendance.repo";
import {
  BulkMarkStudentAttendanceDto,
  MarkStudentAttendanceDto,
  ResolveStudentAttendanceDto,
  StudentAttendanceStatus,
} from "./student-attendance.dto";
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

export type StudentAttendanceRow = ReconciledAttendanceRow<StudentAttendanceStatus> & {
  fullname: string;
  classId: string | null;
  sectionId: string | null;
  rollNumber: string | null;
};

const parseDateOnly = (value: string, fieldName: string): Date => {
  const date = parseDateOnlyOrNull(value);
  if (!date) {
    throw createServiceError(`Invalid ${fieldName} format, expected YYYY-MM-DD`, 400);
  }
  return date;
};

const MAX_RANGE_DAYS = 366;

// Statuses that imply the student was on campus — used to decide whether a
// manual entry disagrees with that day's biometric logs.
const EXPECTED_PRESENT_STATUSES = new Set<StudentAttendanceStatus>(["present", "late", "halfday"]);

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

class StudentAttendanceService {
  // Reconciliation happens here on every read, not as a stored/background
  // step — see the StudentAttendance model comment and reconciliation.ts.
  private buildRow(
    user: StudentUserLite,
    dateInput: string,
    record: StudentAttendanceRecord | undefined,
    logs: AttendanceLogLite[] | undefined,
  ): StudentAttendanceRow {
    return {
      ...buildReconciledRow(user.id, dateInput, record, logs, EXPECTED_PRESENT_STATUSES),
      fullname: user.fullname,
      classId: user.classId,
      sectionId: user.sectionId,
      rollNumber: user.rollNumber,
    };
  }

  async listForDate(dateInput: string, classId?: string): Promise<StudentAttendanceRow[]> {
    const date = parseDateOnly(dateInput, "date");
    const dayEnd = new Date(date.getTime() + DAY_MS);

    const students = await studentAttendanceRepository.findActiveStudentUsers(classId);
    if (students.length === 0) {
      return [];
    }

    const userIds = students.map((student) => student.id);

    const [manualRecords, attendanceLogs] = await Promise.all([
      studentAttendanceRepository.findStudentAttendanceForDate(userIds, date),
      studentAttendanceRepository.findAttendanceLogsForUsersOnDate(userIds, date, dayEnd),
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

    return students.map((student) =>
      this.buildRow(student, dateInput, manualByUserId.get(student.id), logsByUserId.get(student.id)),
    );
  }

  // Flat rows across every date in [startDateInput, endDateInput] for either
  // one student (studentId) or a class — used by the monthly calendar views,
  // which need per-day reconciled status rather than raw biometric logs.
  async listForRange(
    startDateInput: string,
    endDateInput: string,
    classId?: string,
    studentId?: string,
  ): Promise<StudentAttendanceRow[]> {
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

    const students = await studentAttendanceRepository.findActiveStudentUsers(
      classId,
      studentId ? [studentId] : undefined,
    );
    if (students.length === 0) {
      return [];
    }

    const userIds = students.map((student) => student.id);

    const [manualRecords, attendanceLogs] = await Promise.all([
      studentAttendanceRepository.findStudentAttendanceForRange(userIds, startDate, rangeEndExclusive),
      studentAttendanceRepository.findAttendanceLogsForUsersInRange(userIds, startDate, rangeEndExclusive),
    ]);

    const manualByUserDate = groupByUserAndDate(manualRecords, (record) => toDateOnlyString(record.date));
    const logsByUserDate = groupByUserAndDate(attendanceLogs, (log) => toNepalDateString(log.timestamp));

    const rows: StudentAttendanceRow[] = [];
    for (const student of students) {
      for (const dateString of dateStrings) {
        const key = `${student.id}|${dateString}`;
        rows.push(
          this.buildRow(
            student,
            dateString,
            manualByUserDate.get(key)?.[0],
            logsByUserDate.get(key) as AttendanceLogLite[] | undefined,
          ),
        );
      }
    }

    return rows;
  }

  async mark(data: MarkStudentAttendanceDto, markedByUserId: string): Promise<StudentAttendanceRow> {
    const date = parseDateOnly(data.date, "date");

    const students = await studentAttendanceRepository.findActiveStudentUsers(undefined, [data.userId]);
    const student = students[0];
    if (!student) {
      throw createServiceError("Student not found", 404);
    }

    const record = await studentAttendanceRepository.upsertManual(
      data.userId,
      date,
      data.status,
      data.note,
      markedByUserId,
    );

    const dayEnd = new Date(date.getTime() + DAY_MS);
    const logs = await studentAttendanceRepository.findAttendanceLogsForUsersOnDate(
      [data.userId],
      date,
      dayEnd,
    );

    return this.buildRow(student, data.date, record, logs);
  }

  async bulkMark(data: BulkMarkStudentAttendanceDto, markedByUserId: string) {
    const date = parseDateOnly(data.date, "date");
    const students = await studentAttendanceRepository.findActiveStudentUsers(
      data.classId,
      data.userIds,
    );

    if (students.length === 0) {
      return { marked: 0 };
    }

    await Promise.all(
      students.map((student) =>
        studentAttendanceRepository.upsertManual(student.id, date, data.status, undefined, markedByUserId),
      ),
    );

    return { marked: students.length };
  }

  async resolve(
    id: string,
    data: ResolveStudentAttendanceDto,
    resolvedByUserId: string,
  ): Promise<StudentAttendanceRow> {
    const existing = await studentAttendanceRepository.findById(id);
    if (!existing) {
      throw createServiceError("Attendance record not found", 404);
    }

    const updated = await studentAttendanceRepository.resolveById(id, data.status, resolvedByUserId);

    const students = await studentAttendanceRepository.findActiveStudentUsers(undefined, [updated.userId]);
    const student = students[0];
    if (!student) {
      throw createServiceError("Student not found", 404);
    }

    const dateInput = toDateOnlyString(updated.date);
    const logs = await studentAttendanceRepository.findAttendanceLogsForUsersOnDate(
      [updated.userId],
      updated.date,
      new Date(updated.date.getTime() + DAY_MS),
    );

    return this.buildRow(student, dateInput, updated, logs);
  }
}

export { createServiceError };
export const studentAttendanceService = new StudentAttendanceService();
