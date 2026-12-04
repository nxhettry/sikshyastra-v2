/**
 * Checks src/lib/calendar against nepali-date-converter for every day the BS
 * table covers, plus the month/format helpers the attendance reports rely on.
 *
 *   npx tsx scripts/verify-bs-calendar.ts
 */
import assert from "node:assert/strict";
import NepaliDate from "nepali-date-converter";
import {
  addDays,
  BS_MAX_DAY,
  BS_MIN_DAY,
  bsToDayKey,
  currentMonth,
  dayKeyToBs,
  eachDay,
  formatBsDay,
  instantToDayKey,
  monthMatrix,
  monthRange,
  shiftMonth,
  toDayKey,
} from "../src/lib/calendar";

const libraryBs = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  const nd = new NepaliDate(new Date(y, m - 1, d));
  return { year: nd.getYear(), month: nd.getMonth() + 1, day: nd.getDate() };
};

let checked = 0;
for (let key = BS_MIN_DAY; key <= BS_MAX_DAY; key = addDays(key, 1)) {
  const ours = dayKeyToBs(key);
  assert.deepEqual(ours, libraryBs(key), `AD→BS mismatch on ${key}`);
  assert.equal(bsToDayKey(ours), key, `BS→AD round trip failed on ${key}`);
  checked += 1;
}

assert.deepEqual(monthRange("BS", { year: 2083, month: 8 }), { from: "2026-11-17", to: "2026-12-15" });
assert.deepEqual(monthRange("AD", { year: 2024, month: 2 }), { from: "2024-02-01", to: "2024-02-29" });
assert.equal(eachDay(monthRange("BS", { year: 2083, month: 8 })).length, 29);
assert.deepEqual(shiftMonth({ year: 2083, month: 1 }, -1), { year: 2082, month: 12 });
assert.deepEqual(shiftMonth({ year: 2083, month: 12 }, 1), { year: 2084, month: 1 });
assert.equal(monthMatrix("BS", { year: 2083, month: 8 }).length % 7, 0);

// 00:30 NPT on Nov 23 is still Nov 22 in UTC: the Nepali day must win.
const earlyMorning = new Date("2026-11-22T18:45:00.000Z");
assert.equal(instantToDayKey(earlyMorning), "2026-11-23");
assert.equal(toDayKey("2026-11-22T18:45:00.000Z"), "2026-11-23");
assert.deepEqual(currentMonth("BS", earlyMorning), { year: 2083, month: 8 });
assert.equal(formatBsDay("2026-11-23"), "7 Mangsir 2083");

console.log(`BS calendar verified: ${checked} days (${BS_MIN_DAY} → ${BS_MAX_DAY}) match nepali-date-converter.`);
