"use client";

import { memo, useCallback } from "react";
import { cn } from "@/lib/utils";
import type { CalendarMatrix } from "@/lib/calendar-date";

const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

interface DayCellProps {
  ad: string;
  day: number;
  isSelected: boolean;
  isToday: boolean;
  isDisabled: boolean;
  onSelect: (ad: string) => void;
}

// Memoized so moving the selected/today highlight across a 42-cell grid only
// re-renders the one or two cells whose props actually changed.
const DayCell = memo(function DayCell({
  ad,
  day,
  isSelected,
  isToday,
  isDisabled,
  onSelect,
}: DayCellProps) {
  const handleClick = useCallback(() => {
    if (!isDisabled) onSelect(ad);
  }, [ad, isDisabled, onSelect]);

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={handleClick}
      aria-current={isToday ? "date" : undefined}
      aria-selected={isSelected}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-md text-sm transition-colors",
        isDisabled && "cursor-not-allowed text-gray-300 dark:text-gray-600",
        !isDisabled && !isSelected && "hover:bg-gray-100 dark:hover:bg-gray-800",
        isToday && !isSelected && "font-semibold text-blue-600 dark:text-blue-400",
        isSelected && "bg-blue-600 font-semibold text-white hover:bg-blue-600"
      )}
    >
      {day}
    </button>
  );
});

interface CalendarGridProps {
  matrix: CalendarMatrix;
  selectedAd?: string;
  todayAd: string;
  minAd?: string;
  maxAd?: string;
  onSelect: (ad: string) => void;
}

export const CalendarGrid = memo(function CalendarGrid({
  matrix,
  selectedAd,
  todayAd,
  minAd,
  maxAd,
  onSelect,
}: CalendarGridProps) {
  return (
    <div className="p-3">
      <div className="mb-1 grid grid-cols-7 gap-1">
        {WEEKDAY_LABELS.map((label) => (
          <div
            key={label}
            className="flex h-6 w-8 items-center justify-center text-xs font-medium text-gray-400"
          >
            {label}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {matrix.map((cell, index) =>
          cell ? (
            <DayCell
              key={cell.ad}
              ad={cell.ad}
              day={cell.day}
              isSelected={cell.ad === selectedAd}
              isToday={cell.ad === todayAd}
              isDisabled={(!!minAd && cell.ad < minAd) || (!!maxAd && cell.ad > maxAd)}
              onSelect={onSelect}
            />
          ) : (
            <div key={`empty-${index}`} className="h-8 w-8" />
          )
        )}
      </div>
    </div>
  );
});
