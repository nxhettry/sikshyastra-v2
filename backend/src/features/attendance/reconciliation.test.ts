import assert from "node:assert/strict";
import { test } from "node:test";
import { AttendanceLogLite, buildReconciledRow, pairFirstLastPunch } from "./reconciliation";

const punch = (iso: string, status: "CheckIn" | "CheckOut" = "CheckIn"): AttendanceLogLite => ({
  userId: "u1",
  timestamp: new Date(iso),
  status,
});

test("first punch is check-in and last is check-out, ignoring device keys", () => {
  const result = pairFirstLastPunch([
    punch("2026-11-05T10:30:00.000Z", "CheckOut"),
    punch("2026-11-05T03:50:00.000Z", "CheckOut"),
    punch("2026-11-05T07:00:00.000Z"),
  ]);
  assert.equal(result.checkIn?.toISOString(), "2026-11-05T03:50:00.000Z");
  assert.equal(result.checkOut?.toISOString(), "2026-11-05T10:30:00.000Z");
});

test("a repeat punch within 30 minutes is not a check-out", () => {
  const result = pairFirstLastPunch([punch("2026-11-05T03:50:00.000Z"), punch("2026-11-05T04:10:00.000Z")]);
  assert.equal(result.checkIn?.toISOString(), "2026-11-05T03:50:00.000Z");
  assert.equal(result.checkOut, null);
});

test("no punches means no times", () => {
  assert.deepEqual(pairFirstLastPunch([]), { checkIn: null, checkOut: null });
});

test("reconciled row exposes paired times", () => {
  const row = buildReconciledRow(
    "u1",
    "2026-11-05",
    undefined,
    [punch("2026-11-05T03:50:00.000Z"), punch("2026-11-05T10:30:00.000Z")],
    new Set(["present"]),
  );
  assert.equal(row.status, "present");
  assert.equal(row.biometricCheckIn, "2026-11-05T03:50:00.000Z");
  assert.equal(row.biometricCheckOut, "2026-11-05T10:30:00.000Z");
});
