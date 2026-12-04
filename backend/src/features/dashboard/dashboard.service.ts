import prisma from "../../lib/prisma";
import { nepalDayStart, nepalToday } from "../../lib/nepal-time";
import { resolveUserRoleValues } from "../user/user.repo";
import { userService } from "../user/user.service";

export interface DashboardRecentUser {
  id: string;
  fullname: string;
  email: string | null;
  role: string;
  isActive: boolean;
  createdAt: Date;
}

export interface DashboardRecentLogbook {
  id: string;
  teacherName: string;
  subjectName: string;
  className: string;
  topic: string;
  sessionDate: Date;
  duration: number;
  isLateEntry: boolean;
}

export interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  totalStaff: number;
  logbookEntriesThisMonth: number;
  attendanceRateToday: number;
  recentUsers: DashboardRecentUser[];
  recentLogbooks: DashboardRecentLogbook[];
}

const RECENT_ITEMS_LIMIT = 5;

class DashboardService {
  private async getStaffWhere() {
    // "Staff" = every user account that isn't a student or a guardian login.
    // Resolved against the live UserRole enum so this never drifts from the
    // definition userService.getUsers(type: "staff") already uses.
    const excludedRoles = await resolveUserRoleValues(["student", "parent"], {
      allowMissing: true,
    });

    return excludedRoles.length > 0
      ? { isActive: true, role: { notIn: excludedRoles } }
      : { isActive: true };
  }

  private async getAttendanceRateToday(staffWhere: Record<string, unknown>) {
    const staffIds = await prisma.user.findMany({
      where: staffWhere,
      select: { id: true },
    });

    if (staffIds.length === 0) {
      return { totalStaff: 0, attendanceRateToday: 0 };
    }

    const today = nepalToday();
    const dayStart = nepalDayStart(today);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

    const presentLogs = await prisma.attendanceLog.findMany({
      where: {
        userId: { in: staffIds.map((staff) => staff.id) },
        timestamp: { gte: dayStart, lt: dayEnd },
      },
      distinct: ["userId"],
      select: { userId: true },
    });

    const totalStaff = staffIds.length;
    const attendanceRateToday = Math.round((presentLogs.length / totalStaff) * 100);

    return { totalStaff, attendanceRateToday };
  }

  private async getRecentLogbooks(): Promise<DashboardRecentLogbook[]> {
    const logbooks = await prisma.logbook.findMany({
      orderBy: { submittedAt: "desc" },
      take: RECENT_ITEMS_LIMIT,
      select: {
        id: true,
        classId: true,
        topic: true,
        topicLabel: true,
        sessionDate: true,
        duration: true,
        isLateEntry: true,
        teacher: { select: { fullname: true } },
        subject: { select: { name: true } },
      },
    });

    const classIds = [...new Set(logbooks.map((logbook) => logbook.classId))];
    const classes = classIds.length > 0
      ? await prisma.class.findMany({
          where: { id: { in: classIds } },
          select: { id: true, name: true },
        })
      : [];
    const classNameById = new Map(classes.map((klass) => [klass.id, klass.name]));

    return logbooks.map((logbook) => ({
      id: logbook.id,
      teacherName: logbook.teacher?.fullname ?? "Unknown",
      subjectName: logbook.subject?.name ?? "Unknown",
      className: classNameById.get(logbook.classId) ?? "Unknown",
      topic: logbook.topicLabel || logbook.topic,
      sessionDate: logbook.sessionDate,
      duration: logbook.duration,
      isLateEntry: logbook.isLateEntry,
    }));
  }

  async getStats(): Promise<DashboardStats> {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const staffWhere = await this.getStaffWhere();

    const [totalStudents, activeStudents, logbookEntriesThisMonth, attendance, recentStaff, recentLogbooks] =
      await Promise.all([
        prisma.studentProfile.count({}),
        prisma.studentProfile.count({ where: { status: { equals: "active", mode: "insensitive" } } }),
        prisma.logbook.count({
          where: { sessionDate: { gte: monthStart, lt: monthEnd } },
        }),
        this.getAttendanceRateToday(staffWhere),
        userService.getUsers({ type: "staff", search: "", status: "active", page: 1, limit: RECENT_ITEMS_LIMIT }),
        this.getRecentLogbooks(),
      ]);

    return {
      totalStudents,
      activeStudents,
      totalStaff: attendance.totalStaff,
      logbookEntriesThisMonth,
      attendanceRateToday: attendance.attendanceRateToday,
      recentUsers: recentStaff.users.map((user) => ({
        id: user.id,
        fullname: user.fullname,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      })),
      recentLogbooks,
    };
  }
}

export const dashboardService = new DashboardService();
