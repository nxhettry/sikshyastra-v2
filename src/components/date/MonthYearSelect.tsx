"use client";

import { memo, useCallback, useMemo } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type CalendarSystem, type MonthRef, currentMonth, monthOptions, yearOptions } from "@/lib/calendar";
import { cn } from "@/lib/utils";

interface MonthYearSelectProps {
  system: CalendarSystem;
  value: MonthRef;
  onChange: (value: MonthRef) => void;
  /** Wrapper for each labelled select; lets callers fit the pair into their own grid. */
  fieldClassName?: string;
  triggerClassName?: string;
}

const LABEL_CLASS = "text-sm font-medium text-gray-700 dark:text-gray-300";

/** Month and year pickers in the school's calendar (BS months for a BS school). */
export const MonthYearSelect = memo(function MonthYearSelect({
  system,
  value,
  onChange,
  fieldClassName,
  triggerClassName,
}: MonthYearSelectProps) {
  const months = useMemo(() => monthOptions(system), [system]);
  const years = useMemo(() => {
    const options = yearOptions(system, currentMonth(system).year);
    return options.includes(value.year) ? options : [...options, value.year].sort((a, b) => a - b);
  }, [system, value.year]);

  const handleMonth = useCallback((next: string) => onChange({ year: value.year, month: Number(next) }), [onChange, value.year]);
  const handleYear = useCallback((next: string) => onChange({ year: Number(next), month: value.month }), [onChange, value.month]);

  const calendarTag = system === "BS" ? " (BS)" : "";

  return (
    <>
      <div className={cn("space-y-2", fieldClassName)}>
        <label className={LABEL_CLASS}>Month{calendarTag}</label>
        <Select value={String(value.month)} onValueChange={handleMonth}>
          <SelectTrigger className={triggerClassName}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {months.map((option) => (
              <SelectItem key={option.value} value={String(option.value)}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className={cn("space-y-2", fieldClassName)}>
        <label className={LABEL_CLASS}>Year{calendarTag}</label>
        <Select value={String(value.year)} onValueChange={handleYear}>
          <SelectTrigger className={triggerClassName}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {years.map((year) => (
              <SelectItem key={year} value={String(year)}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  );
});
