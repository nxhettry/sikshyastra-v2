import { attachStudentClassNames } from "../../lib/student-class-names";
import { compareStudentOrder, profileStudentOrder } from "../../lib/student-order";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { attendanceRepository } from "../attendance/attendance.repo";
import { AttendanceLogLite } from "../attendance/reconciliation";
import { StudentAttendanceStatus } from "./student-attendance.dto";

export type StudentUserLite = {
  id: string;
  fullname: string;
  classId: string | null;
  sectionId: string | null;
  rollNumber: string | null;
};

export type { AttendanceLogLite };

export type StudentAttendanceRecord = {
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

class StudentAttendanceRepository {
  // Only real students carry a StudentProfile row, so that relation is the
  // authoritative "is this a student" signal — no role-string check needed.
  // StudentProfile.status is stored upper-cased in the DB (see
  // student-records.service.ts mapStudentStatusToDb) even though the API
  // layer speaks lowercase — this queries the raw column, so it must match.
  async findActiveStudentUsers(classId?: string, userIds?: string[]): Promise<StudentUserLite[]> {
    const users = await prisma.user.findMany({
      where: {
        isActive: true,
        studentProfile: {
          is: {
            status: "ACTIVE",
            ...(classId ? { classId } : {}),
          },
        },
        ...(userIds && userIds.length > 0 ? { id: { in: userIds } } : {}),
      },
      select: {
        id: true,
        fullname: true,
        studentProfile: { select: { classId: true, sectionId: true, rollNumber: true } },
      },
      orderBy: { fullname: "asc" },
    });

    await attachStudentClassNames(users.map(u=>u.studentProfile));
    return users.sort((a,b) => compareStudentOrder(profileStudentOrder(a),profileStudentOrder(b))).map((user) => ({
      id: user.id,
      fullname: user.fullname,
      classId: user.studentProfile?.classId ?? null,
      sectionId: user.studentProfile?.sectionId ?? null,
      rollNumber: user.studentProfile?.rollNumber ?? null,
    }));
  }

  async findAttendanceLogsForUsersOnDate(
    userIds: string[],
    dayStart: Date,
    dayEnd: Date,
  ): Promise<AttendanceLogLite[]> {
    return attendanceRepository.findLogsForUsersOnDate(userIds, dayStart, dayEnd);
  }

  async findAttendanceLogsForUsersInRange(
    userIds: string[],
    rangeStart: Date,
    rangeEndExclusive: Date,
  ): Promise<AttendanceLogLite[]> {
    return attendanceRepository.findLogsForUsersInRange(userIds, rangeStart, rangeEndExclusive);
  }

  async findStudentAttendanceForDate(userIds: string[], date: Date): Promise<StudentAttendanceRecord[]> {
    if (userIds.length === 0) {
      return [];
    }

    return prisma.studentAttendance.findMany({
      where: {
        userId: { in: userIds },
        date,
      },
    });
  }

  async findStudentAttendanceForRange(
    userIds: string[],
    rangeStart: Date,
    rangeEndExclusive: Date,
  ): Promise<StudentAttendanceRecord[]> {
    if (userIds.length === 0) {
      return [];
    }

    return prisma.studentAttendance.findMany({
      where: {
        userId: { in: userIds },
        date: { gte: rangeStart, lt: rangeEndExclusive },
      },
    });
  }

  async findById(id: string): Promise<StudentAttendanceRecord | null> {
    return prisma.studentAttendance.findUnique({ where: { id } });
  }

  async upsertManual(
    userId: string,
    date: Date,
    status: StudentAttendanceStatus,
    note: string | undefined,
    markedByUserId: string,
  ): Promise<StudentAttendanceRecord> {
    const schoolId = getCurrentSchoolId();

    return prisma.studentAttendance.upsert({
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
    status: StudentAttendanceStatus,
    markedByUserId: string,
  ): Promise<StudentAttendanceRecord> {
    return prisma.studentAttendance.update({
      where: { id },
      data: {
        status,
        source: "reconciled",
        markedByUserId,
      },
    });
  }
}

export const studentAttendanceRepository = new StudentAttendanceRepository();
