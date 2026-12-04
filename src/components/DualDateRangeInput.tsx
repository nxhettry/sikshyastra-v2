"use client";

import { useCallback, useState } from "react";
import { DualDateInput } from "@/components/DualDateInput";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useCalendarSystem } from "@/hooks/useCalendarSystem";
import type { CalendarMode } from "@/lib/calendar-date";

interface DualDateRangeInputProps {
  from?: string;
  to?: string;
  onChangeFrom: (value: string) => void;
  onChangeTo: (value: string) => void;
  disabled?: boolean;
  className?: string;
  /** Calendar both fields open in; defaults to the school's calendar system. */
  defaultMode?: CalendarMode;
  /** Labels above each field — pass "" to suppress either one. Defaults to "From"/"To". */
  fromLabel?: string;
  toLabel?: string;
}

/**
 * A from/to pair sharing one AD⇄BS mode toggle, instead of each DualDateInput
 * flipping independently — used by report filters (trial balance, P&L,
 * balance sheet, journals, …) where both ends of a range should always read
 * in the same calendar.
 */
export function DualDateRangeInput({
  from,
  to,
  onChangeFrom,
  onChangeTo,
  disabled,
  className,
  defaultMode,
  fromLabel = "From",
  toLabel = "To",
}: DualDateRangeInputProps) {
  const schoolCalendar = useCalendarSystem();
  const [pickedMode, setMode] = useState<CalendarMode | null>(null);
  const mode = pickedMode ?? defaultMode ?? schoolCalendar;

  const handleFromChange = useCallback(
    (value: string) => onChangeFrom(value),
    [onChangeFrom]
  );
  const handleToChange = useCallback((value: string) => onChangeTo(value), [onChangeTo]);

  return (
    <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", className)}>
      {/* DualDateInput's mode toggle is local, internal state that only reads
          defaultMode on mount — keying by `mode` forces a remount so the
          shared toggle below actually flips both fields together. */}
      <div className="space-y-1">
        {fromLabel && (
          <Label className="block text-xs text-gray-500">{fromLabel}</Label>
        )}
        <DualDateInput
          key={`from-${mode}`}
          value={from}
          onChange={handleFromChange}
          max={to}
          disabled={disabled}
          defaultMode={mode}
          allowClear={false}
          hideModeToggle
        />
      </div>
      <div className="space-y-1">
        {toLabel && <Label className="block text-xs text-gray-500">{toLabel}</Label>}
        <DualDateInput
          key={`to-${mode}`}
          value={to}
          onChange={handleToChange}
          min={from}
          disabled={disabled}
          defaultMode={mode}
          allowClear={false}
          hideModeToggle
        />
      </div>
      <div className="col-span-full flex items-center justify-end gap-2 text-xs text-gray-500">
        <span>Show dates in:</span>
        <button
          type="button"
          onClick={() => setMode("AD")}
          className={cn(
            "rounded px-2 py-0.5",
            mode === "AD" ? "bg-blue-600 text-white" : "hover:bg-gray-100 dark:hover:bg-gray-800"
          )}
        >
          AD
        </button>
        <button
          type="button"
          onClick={() => setMode("BS")}
          className={cn(
            "rounded px-2 py-0.5",
            mode === "BS" ? "bg-blue-600 text-white" : "hover:bg-gray-100 dark:hover:bg-gray-800"
          )}
        >
          BS
        </button>
      </div>
    </div>
  );
}
