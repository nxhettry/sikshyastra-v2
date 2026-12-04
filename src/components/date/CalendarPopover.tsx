"use client";

import { useCallback, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarGrid } from "@/components/date/CalendarGrid";
import {
  BS_MONTHS_EN,
  buildAdMonthMatrix,
  buildBsMonthMatrix,
  getBsToday,
  shiftAdMonth,
  shiftBsMonth,
  toAdInputValue,
  toBsFromAd,
  type CalendarMode,
} from "@/lib/calendar-date";

interface CalendarPopoverProps {
  mode: CalendarMode;
  value?: string; // AD YYYY-MM-DD
  min?: string;
  max?: string;
  onSelect: (ad: string) => void;
  disabled?: boolean;
  trigger: React.ReactNode;
}

const todayAd = () => toAdInputValue(new Date());

export function CalendarPopover({
  mode,
  value,
  min,
  max,
  onSelect,
  disabled,
  trigger,
}: CalendarPopoverProps) {
  const [open, setOpen] = useState(false);

  // View position is independent of the selected value — opening the
  // popover should land on the selected month, but navigating around must
  // not move the actual selection until a day is clicked.
  const [viewYear, setViewYear] = useState<number>(0);
  const [viewMonth, setViewMonth] = useState<number>(0);

  const initializeView = useCallback(() => {
    if (mode === "AD") {
      const base = value ? new Date(value) : new Date();
      setViewYear(base.getFullYear());
      setViewMonth(base.getMonth());
    } else {
      const base = (value && toBsFromAd(value)) || getBsToday();
      setViewYear(base.year);
      setViewMonth(base.month);
    }
  }, [mode, value]);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (next) initializeView();
      setOpen(next);
    },
    [initializeView]
  );

  const goToPreviousMonth = useCallback(() => {
    const shift = mode === "AD" ? shiftAdMonth : shiftBsMonth;
    const next = shift(viewYear, viewMonth, -1);
    setViewYear(next.year);
    setViewMonth(next.month);
  }, [mode, viewYear, viewMonth]);

  const goToNextMonth = useCallback(() => {
    const shift = mode === "AD" ? shiftAdMonth : shiftBsMonth;
    const next = shift(viewYear, viewMonth, 1);
    setViewYear(next.year);
    setViewMonth(next.month);
  }, [mode, viewYear, viewMonth]);

  const matrix = useMemo(() => {
    if (viewYear === 0) return [];
    return mode === "AD"
      ? buildAdMonthMatrix(viewYear, viewMonth)
      : buildBsMonthMatrix(viewYear, viewMonth);
  }, [mode, viewYear, viewMonth]);

  const monthLabel =
    mode === "AD"
      ? new Date(viewYear, viewMonth, 1).toLocaleString("en-US", {
          month: "long",
          year: "numeric",
        })
      : `${BS_MONTHS_EN[viewMonth] ?? ""} ${viewYear}`;

  const handleSelect = useCallback(
    (ad: string) => {
      onSelect(ad);
      setOpen(false);
    },
    [onSelect]
  );

  return (
    // `modal` is required so the popover still opens when the field is rendered
    // inside a modal Dialog/Sheet — a non-modal Radix popover is suppressed by
    // the surrounding modal layer and never opens (most date fields live in dialogs).
    <Popover open={open} onOpenChange={handleOpenChange} modal>
      <PopoverTrigger asChild disabled={disabled}>
        {trigger}
      </PopoverTrigger>
      <PopoverContent className="w-auto">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={goToPreviousMonth}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium">{monthLabel}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={goToNextMonth}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {matrix.length > 0 && (
          <CalendarGrid
            matrix={matrix}
            selectedAd={value}
            todayAd={todayAd()}
            minAd={min}
            maxAd={max}
            onSelect={handleSelect}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
