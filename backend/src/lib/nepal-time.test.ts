import assert from "node:assert/strict";
import { test } from "node:test";
import { nepalDayStart, nepalDaysWindow, nepalToday, toNepalDateString, toNepalDateTimeString } from "./nepal-time";

test("Nepal day starts at 18:15 UTC on the previous calendar day", () => {
  assert.equal(nepalDayStart(new Date("2026-11-05T00:00:00.000Z")).toISOString(), "2026-11-04T18:15:00.000Z");
});

test("early-morning punches stay on their Nepal date", () => {
  // 05:00 NPT on 5 Nov is 23:15 UTC on 4 Nov.
  assert.equal(toNepalDateString(new Date("2026-11-04T23:15:00.000Z")), "2026-11-05");
  assert.equal(toNepalDateString(new Date("2026-11-04T18:14:59.000Z")), "2026-11-04");
});

test("today follows the Nepal calendar, not UTC", () => {
  assert.equal(nepalToday(new Date("2026-11-04T19:00:00.000Z")).toISOString(), "2026-11-05T00:00:00.000Z");
});

test("export times are Nepal wall-clock time", () => {
  assert.equal(toNepalDateTimeString(new Date("2026-11-04T23:15:30.000Z")), "2026-11-05 05:00:30");
});

test("a run of Nepal days covers 00:00 NPT on the first day to 24:00 NPT on the last", () => {
  assert.deepEqual(nepalDaysWindow("2026-11-17", "2026-12-15"), {
    gte: new Date("2026-11-16T18:15:00.000Z"),
    lt: new Date("2026-12-15T18:15:00.000Z"),
  });
  assert.deepEqual(nepalDaysWindow("2026-11-17"), { gte: new Date("2026-11-16T18:15:00.000Z") });
});

test("bad or reversed day ranges are rejected", () => {
  assert.equal(nepalDaysWindow("2026-02-30"), null);
  assert.equal(nepalDaysWindow("2026-11-17T00:00:00Z"), null);
  assert.equal(nepalDaysWindow("2026-12-15", "2026-11-17"), null);
});
