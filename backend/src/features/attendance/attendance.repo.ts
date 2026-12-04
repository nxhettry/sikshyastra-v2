import prisma from "../../lib/prisma";
import { nepalDayStart } from "../../lib/nepal-time";

/** Bounds on AttendanceLog.timestamp; `lt` for Nepal-day windows, `lte` for legacy instant ranges. */
export interface LogTimestampFilter {
  gte?: Date;
  lt?: Date;
  lte?: Date;
}
import { AttendanceLogLite } from "./reconciliation";
import { DeviceUserDto } from "./attendance.dto";

const userModel = (prisma as unknown as { user: any }).user;
const attendanceLogModel = (prisma as unknown as { attendanceLog: any }).attendanceLog;
const transactionClient = prisma as unknown as {
  $transaction: <T>(fn: (tx: any) => Promise<T>) => Promise<T>;
};

const DEVICE_USER_CHUNK_SIZE = 1000;

export type UserBiometricRecord = {
  id: string;
  biometricId: string | null;
  fullname: string;
  email: string | null;
};

export type AttendanceLogRecord = {
  id: string;
  userId: string | null;
  biometricId: string;
  timestamp: Date;
  deviceId: string | null;
  status: "CheckIn" | "CheckOut";
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    biometricId: string | null;
    fullname: string;
    email: string | null;
  } | null;
};

export type AttendanceLogCreateInput = {
  userId: string | null;
  biometricId: string;
  timestamp: Date;
  deviceId: string;
  status: "CheckIn" | "CheckOut";
  deviceTime: Date | null;
  clockSkewMs: number | null;
  deviceLogIndex: number | null;
  punchState: string | null;
  verifyType: number | null;
};

class AttendanceRepository {
  async findUsersByBiometricIds(biometricIds: string[]) {
    if (biometricIds.length === 0) {
      return [] as UserBiometricRecord[];
    }

    return userModel.findMany({
      where: {
        biometricId: {
          in: biometricIds,
        },
      },
      select: {
        id: true,
        biometricId: true,
        fullname: true,
        email: true,
      },
    }) as Promise<UserBiometricRecord[]>;
  }

  async createManyLogs(logs: AttendanceLogCreateInput[]) {
    if (logs.length === 0) {
      return {
        count: 0,
      };
    }

    return attendanceLogModel.createMany({
      data: logs,
      skipDuplicates: true,
    }) as Promise<{ count: number }>;
  }

  async findByUser(userId: string, timestamp?: LogTimestampFilter) {
    return attendanceLogModel.findMany({
      where: {
        userId,
        ...(timestamp ? { timestamp } : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            fullname: true,
            email: true,
            biometricId: true,
          },
        },
      },
      orderBy: {
        timestamp: "desc",
      },
    }) as Promise<AttendanceLogRecord[]>;
  }

  async findAll(timestamp?: LogTimestampFilter, limit = 500) {
    return attendanceLogModel.findMany({
      where: {
        userId: { not: null },
        ...(timestamp ? { timestamp } : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            fullname: true,
            email: true,
            biometricId: true,
          },
        },
      },
      orderBy: {
        timestamp: "desc",
      },
      take: limit,
    }) as Promise<AttendanceLogRecord[]>;
  }

  // The agent uploads the device's full user table, so the stored snapshot
  // for that device is replaced rather than merged.
  async replaceDeviceUsers(deviceSerial: string, users: DeviceUserDto[]) {
    const uniqueUsers = [...new Map(users.map((user) => [user.deviceUserId, user])).values()];
    const lastSeenAt = new Date();

    return transactionClient.$transaction(async (tx) => {
      await tx.biometricDeviceUser.deleteMany({ where: { deviceSerial } });

      let stored = 0;
      for (let i = 0; i < uniqueUsers.length; i += DEVICE_USER_CHUNK_SIZE) {
        const chunk = uniqueUsers.slice(i, i + DEVICE_USER_CHUNK_SIZE);
        const result = await tx.biometricDeviceUser.createMany({
          data: chunk.map((user) => ({ ...user, deviceSerial, lastSeenAt })),
        });
        stored += result.count;
      }
      return stored;
    });
  }

  // Used by staff-attendance and student-attendance to reconcile a manual
  // entry against that day's device punches — see reconciliation.ts. Both
  // bounds are date-only values; they are widened to Nepal day boundaries.
  async findLogsForUsersOnDate(userIds: string[], date: Date, nextDate: Date): Promise<AttendanceLogLite[]> {
    if (userIds.length === 0) {
      return [];
    }

    return attendanceLogModel.findMany({
      where: {
        userId: { in: userIds },
        timestamp: { gte: nepalDayStart(date), lt: nepalDayStart(nextDate) },
      },
      select: {
        userId: true,
        timestamp: true,
        status: true,
      },
      orderBy: { timestamp: "asc" },
    }) as Promise<AttendanceLogLite[]>;
  }

  async findLogsForUsersInRange(
    userIds: string[],
    rangeStart: Date,
    rangeEndExclusive: Date,
  ): Promise<AttendanceLogLite[]> {
    if (userIds.length === 0) {
      return [];
    }

    return attendanceLogModel.findMany({
      where: {
        userId: { in: userIds },
        timestamp: { gte: nepalDayStart(rangeStart), lt: nepalDayStart(rangeEndExclusive) },
      },
      select: {
        userId: true,
        timestamp: true,
        status: true,
      },
      orderBy: { timestamp: "asc" },
    }) as Promise<AttendanceLogLite[]>;
  }
}

export const attendanceRepository = new AttendanceRepository();
