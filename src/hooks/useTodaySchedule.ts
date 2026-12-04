"use client";

import { useMemo } from "react";
import { useMySchedules } from "@/hooks/useSchedule";
import { useMyLogbooks } from "@/hooks/useLogbook";
import { dayOfWeek, toDayKey, todayKey, type DayKey } from "@/lib/calendar/day-key";

export interface PopulatedClass {
  _id: string;
  name: string;
  grade?: string;
}

export interface PopulatedSubject {
  _id: string;
  name: string;
}

interface PopulatedRef {
  _id: string;
}

interface LogbookEntry {
  teacherId?: string | PopulatedRef | null;
  startTime: string;
}

export interface Period {
  startTime: string;
  endTime: string;
  classId: PopulatedClass;
  subjectId: PopulatedSubject;
  sectionId?: PopulatedRef | string;
  roomNumber?: string;
  isBreak?: boolean;
  breakType?: "lunch" | "short" | "assembly";
}

interface DailySchedule {
  day: string;
  periods: Period[];
}

interface Schedule {
  _id: string;
  effectiveFrom: string;
  effectiveUntil?: string | null;
  isActive: boolean;
  weeklySchedule: DailySchedule[];
}

export interface ExtendedPeriod extends Period {
  scheduleId: string;
  hasLogEntry: boolean;
}

const DAY_NAMES = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const isEffectiveOn = (schedule: Schedule, day: DayKey) => {
  const from = toDayKey(schedule.effectiveFrom);
  const until = toDayKey(schedule.effectiveUntil ?? null);
  return schedule.isActive && (!from || from <= day) && (!until || until >= day);
};

/**
 * Resolves the teacher's timetable for one Nepali day and marks which periods
 * already have a logbook entry on that day. Shared by the dashboard (today)
 * and the logbook page (today or a back-dated day) so the date-window and
 * logged-period logic live in exactly one place.
 */
export function useScheduleForDate(date: DayKey) {
  const { data: scheduleData, isLoading: scheduleLoading } = useMySchedules({
    isActive: true,
  });
  const logbookFilters = useMemo(() => ({ sessionDate: date }), [date]);
  const { data: logbooksData, refetch: refetchLogbooks } = useMyLogbooks(logbookFilters);

  // A teacher teaches one period at a time, so the start time identifies the
  // period within the day (logbooks are already filtered to this teacher/day).
  const loggedStartTimes = useMemo(
    () =>
      new Set(
        ((logbooksData?.logbooks ?? []) as LogbookEntry[]).map((log) => toMinutes(log.startTime))
      ),
    [logbooksData]
  );

  const schedule = useMemo<ExtendedPeriod[] | null>(() => {
    const schedules = scheduleData?.schedules as Schedule[] | undefined;
    if (!schedules || schedules.length === 0) return null;

    const validSchedule = schedules.find((s) => isEffectiveOn(s, date));
    if (!validSchedule) return [];

    const dayName = DAY_NAMES[dayOfWeek(date)];
    const periods =
      validSchedule.weeklySchedule?.find((day) => day.day.toLowerCase() === dayName)?.periods ?? [];

    return periods.map((period) => ({
      ...period,
      scheduleId: validSchedule._id,
      hasLogEntry: loggedStartTimes.has(toMinutes(period.startTime)),
    }));
  }, [scheduleData, loggedStartTimes, date]);

  return { schedule, scheduleLoading, refetchLogbooks };
}

export function useTodaySchedule() {
  const today = todayKey();
  const { schedule: todaySchedule, scheduleLoading, refetchLogbooks } = useScheduleForDate(today);

  const nextClass = useMemo<ExtendedPeriod | null>(() => {
    if (!todaySchedule || todaySchedule.length === 0) return null;

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();

    return (
      todaySchedule.find((period) => !period.isBreak && toMinutes(period.startTime) > currentTime) ??
      null
    );
  }, [todaySchedule]);

  return {
    todaySchedule,
    nextClass,
    scheduleLoading,
    refetchLogbooks,
  };
}
