"use client";

import { useCallback, useMemo, useState } from "react";
import {
  type CalendarSystem,
  type DayRange,
  type MonthRef,
  currentMonth,
  formatMonth,
  formatRange,
  isSameMonth,
  isSupportedMonth,
  monthRange,
  otherSystem,
  shiftMonth,
} from "@/lib/calendar";
import { useCalendarSystem } from "./useCalendarSystem";

export interface MonthPeriod {
  system: CalendarSystem;
  month: MonthRef;
  /** AD day keys covering the month, ready for range queries. */
  range: DayRange;
  /** "Mangsir 2083" / "November 2026". */
  label: string;
  /** The month's span in the other calendar: "Nov 17, 2026 – Dec 15, 2026". */
  spanLabel: string;
  isCurrent: boolean;
  setMonth: (month: MonthRef) => void;
  shift: (delta: number) => void;
  reset: () => void;
}

interface PickedMonth {
  system: CalendarSystem;
  month: MonthRef;
}

/**
 * A selected month in the school's calendar, defaulting to the current one.
 * A pick made under one calendar is dropped if the system changes (e.g. the
 * user payload arrives after first render), so the month is never read in the
 * wrong calendar.
 */
export const useMonthPeriod = (): MonthPeriod => {
  const system = useCalendarSystem();
  const [picked, setPicked] = useState<PickedMonth | null>(null);

  const current = useMemo(() => currentMonth(system), [system]);
  const month = picked?.system === system ? picked.month : current;

  const setMonth = useCallback(
    (next: MonthRef) => {
      if (isSupportedMonth(system, next)) setPicked({ system, month: next });
    },
    [system],
  );
  const shift = useCallback((delta: number) => setMonth(shiftMonth(month, delta)), [month, setMonth]);
  const reset = useCallback(() => setPicked(null), []);

  const range = useMemo(() => monthRange(system, month), [system, month]);
  const label = useMemo(() => formatMonth(system, month), [system, month]);
  const spanLabel = useMemo(() => formatRange(otherSystem(system), range), [system, range]);
  const isCurrent = isSameMonth(month, current);

  return useMemo(
    () => ({ system, month, range, label, spanLabel, isCurrent, setMonth, shift, reset }),
    [system, month, range, label, spanLabel, isCurrent, setMonth, shift, reset],
  );
};
