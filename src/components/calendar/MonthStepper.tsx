"use client";

import { memo, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MonthPeriod } from "@/hooks/useMonthPeriod";
import { cn } from "@/lib/utils";

interface MonthStepperProps {
  period: MonthPeriod;
  className?: string;
}

/** Previous / next month with the month name in the school's calendar and its span in the other. */
export const MonthStepper = memo(function MonthStepper({ period, className }: MonthStepperProps) {
  const { shift, label, spanLabel, isCurrent, reset } = period;
  const handlePrev = useCallback(() => shift(-1), [shift]);
  const handleNext = useCallback(() => shift(1), [shift]);

  return (
    <div className={cn("flex items-center justify-between gap-2", className)}>
      <Button variant="ghost" size="icon" onClick={handlePrev} className="h-8 w-8" aria-label="Previous month">
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <div className="text-center">
        <p className="font-semibold text-gray-900 dark:text-gray-100">{label}</p>
        <p className="text-[11px] text-gray-400 dark:text-gray-500">{spanLabel}</p>
        {!isCurrent && (
          <button onClick={reset} className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
            Back to this month
          </button>
        )}
      </div>
      <Button variant="ghost" size="icon" onClick={handleNext} className="h-8 w-8" aria-label="Next month">
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
});
