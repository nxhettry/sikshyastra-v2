"use client";

import { memo, useMemo } from "react";
import { Card } from "@/components/ui/card";
import AttendanceCalendar from "@/components/AttendanceCalendar";
import type { MonthPeriod } from "@/hooks/useMonthPeriod";
import { eachDay, todayKey } from "@/lib/calendar";
import { type AttendanceRowLike, buildAttendanceStats, toCalendarStatus } from "@/lib/attendance/stats";
import type { HolidayScope } from "@/lib/calendar-events";
import { useHolidayKeys } from "@/hooks/useCalendarEvents";

interface PersonAttendanceCardProps {
  title: string;
  subtitle: string;
  rows: readonly Pick<AttendanceRowLike, "date" | "status">[] | undefined;
  isLoading: boolean;
  period: MonthPeriod;
  /** Where unresolved conflicts get fixed, e.g. "Mark Staff Attendance". */
  reviewScreen: string;
  /** Whose calendar holidays apply; staff use whole-school holidays only. Must be memoized. */
  holidayScope?: HolidayScope;
}

const STAT_TILES = [
  { key: "present", label: "Present Days", tone: "green" },
  { key: "absent", label: "Absent Days", tone: "red" },
  { key: "attendanceRate", label: "Attendance Rate", tone: "blue", suffix: "%" },
  { key: "workingDays", label: "Working Days", tone: "purple" },
] as const;

const TONE_CLASS = {
  green: "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400",
  red: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400",
  blue: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400",
  purple: "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-400",
} as const;

/** One person's month: tallies plus the calendar, in the school's calendar system. */
export const PersonAttendanceCard = memo(function PersonAttendanceCard({
  title,
  subtitle,
  rows,
  isLoading,
  period,
  reviewScreen,
  holidayScope = "school",
}: PersonAttendanceCardProps) {
  const today = todayKey();
  const { system, month, range, shift } = period;
  const holidays = useHolidayKeys(range, holidayScope);

  const stats = useMemo(
    () => (rows ? buildAttendanceStats(rows, range, today, holidays) : null),
    [rows, range, today, holidays],
  );

  const statusByDay = useMemo(() => {
    const statusByDate = new Map((rows ?? []).map((row) => [row.date, row.status]));
    return new Map(
      eachDay(range).map((key) => [key, toCalendarStatus(statusByDate.get(key) ?? null, key, today, holidays)]),
    );
  }, [rows, range, today, holidays]);

  return (
    <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">{subtitle}</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-gray-500 dark:text-gray-400">
          Loading attendance data...
        </div>
      ) : (
        <>
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {STAT_TILES.map((tile) => (
                <div key={tile.key} className={`p-4 rounded-lg border ${TONE_CLASS[tile.tone]}`}>
                  <div className="text-2xl font-bold">
                    {stats[tile.key]}
                    {"suffix" in tile ? tile.suffix : ""}
                  </div>
                  <div className="text-xs mt-1 opacity-80">{tile.label}</div>
                </div>
              ))}
            </div>
          )}

          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Calendar View</h4>
            <AttendanceCalendar system={system} month={month} statusByDay={statusByDay} onShiftMonth={shift} />
          </div>

          {stats && (stats.leave > 0 || stats.needsReview > 0) && (
            <div className="border-t dark:border-gray-700 pt-4 flex flex-wrap gap-4 text-sm">
              {stats.leave > 0 && (
                <span className="text-gray-600 dark:text-gray-400">
                  Leave days: <span className="font-semibold dark:text-white">{stats.leave}</span>
                </span>
              )}
              {stats.needsReview > 0 && (
                <span className="text-amber-700 dark:text-amber-400">
                  {stats.needsReview} day{stats.needsReview === 1 ? "" : "s"} need review in {reviewScreen}
                </span>
              )}
            </div>
          )}
        </>
      )}
    </Card>
  );
});
