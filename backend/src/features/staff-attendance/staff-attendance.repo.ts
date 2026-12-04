import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { resolveUserRoleValues } from "../user/user.repo";
import { attendanceRepository } from "../attendance/attendance.repo";
import { AttendanceLogLite } from "../attendance/reconciliation";
import { StaffAttendanceStatus } from "./staff-attendance.dto";

export type StaffUserLite = {
  id: string;
  fullname: string;
  departmentId: string | null;
};

export type { AttendanceLogLite };

export type StaffAttendanceRecord = {
  id: string;
  userId: string;
  date: Date;
  status: string;
  source: string;
  markedByUserId: string | null;
  biometricCheckIn: Date | null;
  biometricCheckOut: Date | null;
  note: string | null;
};

class StaffAttendanceRepository {
  // "Staff" = every role except student/parent — must stay identical to the
  // definition user.service.ts uses for `type=staff` listing, or the two
  // screens would silently disagree about who counts as staff.
  async findActiveStaffUsers(departmentId?: string, userIds?: string[]): Promise<StaffUserLite[]> {
    const rolesToExclude = await resolveUserRoleValues(["student", "parent"], {
      allowMissing: true,
    });

    return prisma.user.findMany({
      where: {
        isActive: true,
        ...(rolesToExclude.length > 0 ? { role: { notIn: rolesToExclude } } : {}),
        ...(departmentId ? { departmentId } : {}),
        ...(userIds && userIds.length > 0 ? { id: { in: userIds } } : {}),
      },
      select: {
        id: true,
        fullname: true,
        departmentId: true,
      },
      orderBy: { fullname: "asc" },
    });
  }

  async findAttendanceLogsForUsersOnDate(
    userIds: string[],
    dayStart: Date,
    dayEnd: Date,
  ): Promise<AttendanceLogLite[]> {
    return attendanceRepository.findLogsForUsersOnDate(userIds, dayStart, dayEnd);
  }

  async findStaffAttendanceForDate(userIds: string[], date: Date): Promise<StaffAttendanceRecord[]> {
    if (userIds.length === 0) {
      return [];
    }

    return prisma.staffAttendance.findMany({
      where: {
        userId: { in: userIds },
        date,
      },
    });
  }

  async findStaffAttendanceForRange(
    userIds: string[],
    rangeStart: Date,
    rangeEndExclusive: Date,
  ): Promise<StaffAttendanceRecord[]> {
    if (userIds.length === 0) {
      return [];
    }

    return prisma.staffAttendance.findMany({
      where: {
        userId: { in: userIds },
        date: { gte: rangeStart, lt: rangeEndExclusive },
      },
    });
  }

  async findAttendanceLogsForUsersInRange(
    userIds: string[],
    rangeStart: Date,
    rangeEndExclusive: Date,
  ): Promise<AttendanceLogLite[]> {
    return attendanceRepository.findLogsForUsersInRange(userIds, rangeStart, rangeEndExclusive);
  }

  async findById(id: string): Promise<StaffAttendanceRecord | null> {
    return prisma.staffAttendance.findUnique({ where: { id } });
  }

  async upsertManual(
    userId: string,
    date: Date,
    status: StaffAttendanceStatus,
    note: string | undefined,
    markedByUserId: string,
  ): Promise<StaffAttendanceRecord> {
    const schoolId = getCurrentSchoolId();

    return prisma.staffAttendance.upsert({
      where: { schoolId_userId_date: { schoolId, userId, date } },
      create: {
        schoolId,
        userId,
        date,
        status,
        source: "manual",
        note: note || null,
        markedByUserId,
      },
      update: {
        status,
        source: "manual",
        note: note || null,
        markedByUserId,
      },
    });
  }

  async resolveById(
    id: string,
    status: StaffAttendanceStatus,
    markedByUserId: string,
  ): Promise<StaffAttendanceRecord> {
    return prisma.staffAttendance.update({
      where: { id },
      data: {
        status,
        source: "reconciled",
        markedByUserId,
      },
    });
  }
}

export const staffAttendanceRepository = new StaffAttendanceRepository();
