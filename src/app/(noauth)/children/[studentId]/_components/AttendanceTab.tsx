"use client";

import { MonthlyAttendance } from "@/components/pwa/MonthlyAttendance";
import { useChildAttendance } from "@/hooks/useChildData";
import { useMonthPeriod } from "@/hooks/useMonthPeriod";

const NO_LOGS: never[] = [];

export function AttendanceTab({ studentUserId }: { studentUserId: string }) {
  const period = useMonthPeriod();
  const { data, isLoading } = useChildAttendance(studentUserId, period.range.from, period.range.to);

  return <MonthlyAttendance period={period} logs={data?.logs ?? NO_LOGS} isLoading={isLoading} />;
}
