"use client";

import { memo, useMemo, useState } from "react";
import { Calendar, Coffee } from "lucide-react";
import type { ClassDay, ClassPeriod, ClassTimetable } from "@/service/schedule/api";
import { ChipTabs } from "@/components/pwa/ChipTabs";
import { EmptyState, ListSkeleton } from "./ScheduleStates";

const DAY_LABELS: Record<string, string> = {
  sunday: "Sunday",
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
};

const WEEK_ORDER = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
// Nepali schools run Sunday–Friday; used only until the routine has loaded.
const DEFAULT_SCHOOL_DAYS = WEEK_ORDER.slice(0, 6);

const BreakRow = memo(function BreakRow({ period }: { period: ClassPeriod }) {
  const label = period.breakType
    ? period.breakType.charAt(0).toUpperCase() + period.breakType.slice(1)
    : "Break";
  return (
    <div className="flex items-center gap-3 py-2.5 px-4 bg-amber-50 dark:bg-amber-950/20 rounded-xl border border-amber-100 dark:border-amber-900/40">
      <Coffee className="h-4 w-4 text-amber-500 dark:text-amber-400 shrink-0" />
      <span className="text-sm font-medium text-amber-700 dark:text-amber-300">{label}</span>
      <span className="ml-auto text-xs text-amber-600 dark:text-amber-400 shrink-0">
        {period.startTime} – {period.endTime}
      </span>
    </div>
  );
});

const PeriodRow = memo(function PeriodRow({
  period,
  periodNumber,
}: {
  period: ClassPeriod;
  periodNumber: number;
}) {
  return (
    <div className="flex items-start gap-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
      <div className="shrink-0 text-center w-12">
        <p className="text-[10px] font-medium text-gray-400 dark:text-gray-600">P{periodNumber}</p>
        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mt-0.5">{period.startTime}</p>
        <p className="text-[10px] text-gray-400 dark:text-gray-600">{period.endTime}</p>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">{period.subjectName}</p>
          {period.subjectCode && (
            <span className="shrink-0 px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-[10px] font-medium text-blue-600 dark:text-blue-400">
              {period.subjectCode}
            </span>
          )}
        </div>
        {period.teacherName && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{period.teacherName}</p>
        )}
        {period.roomNumber && (
          <p className="text-[10px] text-gray-400 dark:text-gray-600 mt-0.5">Room {period.roomNumber}</p>
        )}
      </div>
    </div>
  );
});

interface ClassDayViewProps {
  timetable?: ClassTimetable;
  isLoading: boolean;
}

export const ClassDayView = memo(function ClassDayView({ timetable, isLoading }: ClassDayViewProps) {
  const dayMap = useMemo(() => {
    const map: Record<string, ClassDay> = {};
    (timetable?.days ?? []).forEach((d) => {
      map[d.day.toLowerCase()] = d;
    });
    return map;
  }, [timetable]);

  const schoolDays = useMemo(() => {
    const withClasses = WEEK_ORDER.filter((day) => dayMap[day]?.periods.length);
    return withClasses.length > 0 ? withClasses : DEFAULT_SCHOOL_DAYS;
  }, [dayMap]);

  const todayKey = WEEK_ORDER[new Date().getDay()];
  const [selectedDay, setSelectedDay] = useState<string>();
  const activeDay =
    selectedDay && schoolDays.includes(selectedDay)
      ? selectedDay
      : schoolDays.includes(todayKey)
        ? todayKey
        : schoolDays[0];

  const dayOptions = useMemo(
    () =>
      schoolDays.map((day) => ({
        value: day,
        label: `${DAY_LABELS[day].slice(0, 3)}${day === todayKey ? " •" : ""}`,
      })),
    [schoolDays, todayKey]
  );

  // Break rows don't take a period number, so numbering is precomputed once.
  const numberedPeriods = useMemo(() => {
    let counter = 0;
    return (dayMap[activeDay]?.periods ?? []).map((period) => ({
      period,
      number: period.isBreak ? 0 : ++counter,
    }));
  }, [dayMap, activeDay]);
  const teachingCount = numberedPeriods.filter((p) => !p.period.isBreak).length;

  return (
    <div className="space-y-4">
      <ChipTabs options={dayOptions} value={activeDay} onChange={setSelectedDay} />

      {isLoading ? (
        <ListSkeleton />
      ) : numberedPeriods.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={`No classes on ${DAY_LABELS[activeDay]}`}
          hint="Select another day to view the timetable"
        />
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {teachingCount} period{teachingCount !== 1 ? "s" : ""} on {DAY_LABELS[activeDay]}
          </p>
          {numberedPeriods.map(({ period, number }, i) =>
            period.isBreak ? (
              <BreakRow key={`break-${i}`} period={period} />
            ) : (
              <PeriodRow
                key={`${period.subjectId}-${period.startTime}-${i}`}
                period={period}
                periodNumber={number}
              />
            )
          )}
        </div>
      )}
    </div>
  );
});
