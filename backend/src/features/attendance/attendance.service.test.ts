import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { AttendanceLogCreateInput, attendanceRepository } from "./attendance.repo";
import { attendanceService } from "./attendance.service";
import { AttendanceLogDto } from "./attendance.dto";

const original = {
  findUsersByBiometricIds: attendanceRepository.findUsersByBiometricIds,
  createManyLogs: attendanceRepository.createManyLogs,
};

afterEach(() => {
  attendanceRepository.findUsersByBiometricIds = original.findUsersByBiometricIds;
  attendanceRepository.createManyLogs = original.createManyLogs;
});

const log = (biometricId: string, timestamp: string): AttendanceLogDto => ({
  biometricId,
  timestamp,
  deviceId: "SERIAL-1",
});

test("sync stores unmatched punches with a null userId and reports them", async () => {
  let written: AttendanceLogCreateInput[] = [];
  attendanceRepository.findUsersByBiometricIds = async () => [
    { id: "user-1", biometricId: "1", fullname: "Ram Sharma", email: null },
  ];
  attendanceRepository.createManyLogs = async (rows) => {
    written = rows;
    return { count: rows.length };
  };

  const result = await attendanceService.syncAttendanceLogs([
    log("1", "2026-11-06T03:00:00.000Z"),
    log("23", "2026-11-06T03:05:00.000Z"),
    log("23", "2026-11-06T09:05:00.000Z"),
    log("1", "not-a-date"),
  ]);

  assert.equal(written.length, 3);
  assert.deepEqual(
    written.map((row) => [row.biometricId, row.userId]),
    [["1", "user-1"], ["23", null], ["23", null]]
  );
  assert.equal(result.inserted, 3);
  assert.equal(result.unlinked, 2);
  assert.deepEqual(result.unknownBiometricIds, ["23"]);
  assert.equal(result.ignored, 1);
  assert.equal(result.total, 4);
});
