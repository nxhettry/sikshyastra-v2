import { AttendanceLogDto, PunchState, SyncDeviceUsersDto } from "./attendance.dto";
import {
  AttendanceLogCreateInput,
  AttendanceLogRecord,
  attendanceRepository,
  LogTimestampFilter,
} from "./attendance.repo";

interface SyncResult {
  success: boolean;
  inserted: number;
  updated: number;
  ignored: number;
  unlinked: number;
  unknownBiometricIds: string[];
  total: number;
  errors?: string[];
}

interface DeviceUsersSyncResult {
  success: boolean;
  received: number;
  stored: number;
}

const toMinuteDate = (value: string | Date) => {
  const date = value instanceof Date ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  date.setSeconds(0, 0);
  return date;
};

// Informational only: reconciliation pairs punches by time, not by this.
const OUT_PUNCH_STATES = new Set<PunchState>(["out", "break_out", "ot_out"]);
const statusFromPunchState = (punchState?: PunchState | null): "CheckIn" | "CheckOut" =>
  punchState && OUT_PUNCH_STATES.has(punchState) ? "CheckOut" : "CheckIn";

const toLegacyLog = (log: AttendanceLogRecord) => {
  return {
    _id: log.id,
    id: log.id,
    userId: log.userId,
    user: log.user
      ? {
          _id: log.user.id,
          id: log.user.id,
          fullname: log.user.fullname,
          email: log.user.email || "",
          biometricId: log.user.biometricId || "",
        }
      : null,
    biometricId: log.biometricId,
    timestamp: log.timestamp,
    deviceId: log.deviceId || "unknown",
    status: log.status,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
  };
};

class AttendanceService {
  async syncAttendanceLogs(logs: AttendanceLogDto[]): Promise<SyncResult> {
    if (!logs || logs.length === 0) {
      return {
        success: true,
        inserted: 0,
        updated: 0,
        ignored: 0,
        unlinked: 0,
        unknownBiometricIds: [],
        total: 0,
      };
    }

    const biometricIds = [...new Set(logs.map((log) => log.biometricId))];

    const users = await attendanceRepository.findUsersByBiometricIds(biometricIds);
    const userIdByBiometricId = new Map(
      users
        .filter((user) => user.biometricId)
        .map((user) => [String(user.biometricId), user.id])
    );

    const errors: string[] = [];
    const unknownBiometricIds = new Set<string>();
    const operations: AttendanceLogCreateInput[] = [];
    let unlinked = 0;

    for (const log of logs) {
      const roundedTime = toMinuteDate(log.timestamp);
      if (!roundedTime) {
        errors.push(`Invalid timestamp for Biometric ID: ${log.biometricId}`);
        continue;
      }

      const userId = userIdByBiometricId.get(log.biometricId) ?? null;
      if (!userId) {
        unlinked += 1;
        unknownBiometricIds.add(log.biometricId);
      }

      operations.push({
        userId,
        biometricId: log.biometricId,
        timestamp: roundedTime,
        deviceId: log.deviceId || "unknown",
        status: log.status || statusFromPunchState(log.punchState),
        deviceTime: log.deviceTime ? new Date(log.deviceTime) : null,
        clockSkewMs: log.clockSkewMs ?? null,
        deviceLogIndex: log.deviceLogIndex ?? null,
        punchState: log.punchState ?? null,
        verifyType: log.verifyType ?? null,
      });
    }

    const result = await attendanceRepository.createManyLogs(operations);

    return {
      success: true,
      inserted: result.count,
      updated: 0,
      ignored: errors.length,
      unlinked,
      unknownBiometricIds: [...unknownBiometricIds],
      total: logs.length,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  async syncDeviceUsers({ deviceSerial, users }: SyncDeviceUsersDto): Promise<DeviceUsersSyncResult> {
    const stored = await attendanceRepository.replaceDeviceUsers(deviceSerial, users);
    return { success: true, received: users.length, stored };
  }

  async getAttendanceByUser(userId: string, timestamp?: LogTimestampFilter) {
    if (!userId) {
      return [];
    }

    const logs = await attendanceRepository.findByUser(userId, timestamp);
    return logs.map(toLegacyLog);
  }

  async getAllAttendance(timestamp?: LogTimestampFilter, limit = 500) {
    const logs = await attendanceRepository.findAll(timestamp, limit);
    return logs.map(toLegacyLog);
  }
}

export const attendanceService = new AttendanceService();
