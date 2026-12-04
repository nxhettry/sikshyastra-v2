"use client";

import { useEffect, useState } from "react";
import { CalendarIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CalendarPopover } from "@/components/date/CalendarPopover";
import { cn } from "@/lib/utils";
import { useCalendarSystem } from "@/hooks/useCalendarSystem";
import { toNpNum } from "@/lib/bs-format";
import {
  type CalendarMode,
  formatBsInputValue,
  getBsDaysInMonth,
  toBsFromAd,
  toAdFromBs,
} from "@/lib/calendar-date";

interface DualDateInputProps {
  id?: string;
  value?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  allowClear?: boolean;
  /** Calendar the field opens in; defaults to the school's calendar system. */
  defaultMode?: CalendarMode;
  /** Adds a click-to-open calendar grid next to the typed input, in whichever mode (AD/BS) is currently active. Defaults to true. */
  showCalendar?: boolean;
  /** Hides the field's own AD/BS toggle row — for a caller (e.g. DualDateRangeInput) that drives `defaultMode` externally with its own shared toggle. */
  hideModeToggle?: boolean;
}

/** AD YYYY-MM-DD → the BS "YYYY-MM-DD" string the typeable field shows, or "" when the value has no BS mapping. */
const adToBsText = (value?: string): string => {
  const bsParts = toBsFromAd(value);
  if (!bsParts) return "";
  return formatBsInputValue(bsParts);
};

/** AD YYYY-MM-DD → the "DD-MM-YYYY" string the typeable AD field shows. */
const adToAdText = (value?: string): string => {
  if (!value) return "";
  const [y, m, d] = value.split("-");
  if (y && m && d) return `${d}-${m}-${y}`;
  return value;
};

const isWithinRange = (value: string, min?: string, max?: string) => {
  if (!value) return true;
  if (min && value < min) return false;
  if (max && value > max) return false;
  return true;
};

export function DualDateInput({
  id,
  value,
  onChange,
  onBlur,
  min,
  max,
  disabled,
  className,
  inputClassName,
  allowClear = true,
  defaultMode,
  showCalendar = true,
  hideModeToggle = false,
}: DualDateInputProps) {
  const schoolCalendar = useCalendarSystem();
  const [pickedMode, setMode] = useState<CalendarMode | null>(null);
  const mode = pickedMode ?? defaultMode ?? schoolCalendar;
  const [validationError, setValidationError] = useState("");
  const [bsTextValue, setBsTextValue] = useState(() => adToBsText(value));
  const [adTextValue, setAdTextValue] = useState(() => adToAdText(value));

  // Keep both typed fields in sync when `value` changes from outside (calendar
  // pick, form reset, mode switch). Compared digits-only so an in-progress edit
  // that already resolves to the same date isn't clobbered mid-typing.
  useEffect(() => {
    const formatted = adToAdText(value);
    setAdTextValue((prev) =>
      prev.replace(/\D/g, "") === formatted.replace(/\D/g, "") ? prev : formatted
    );
  }, [value]);

  useEffect(() => {
    const formatted = adToBsText(value);
    setBsTextValue((prev) =>
      prev.replace(/\D/g, "") === formatted.replace(/\D/g, "") ? prev : formatted
    );
  }, [value]);

  const selectedLabels = (() => {
    if (!value) return null;

    const bsParts = toBsFromAd(value);
    if (!bsParts) {
      return { ad: value, bsEn: "-", bsNp: "-" };
    }

    const bsEn = formatBsInputValue(bsParts);
    return { ad: value, bsEn, bsNp: toNpNum(bsEn) };
  })();

  const handleAdChange = (nextValue: string) => {
    setValidationError("");
    if (!nextValue) {
      setBsTextValue("");
      setAdTextValue("");
    }
    onChange(nextValue);
  };

  const handleModeChange = (nextMode: CalendarMode) => {
    if (disabled) return;
    setMode(nextMode);
  };

  const handleBsTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;

    if (!raw) {
      setBsTextValue("");
      setValidationError("");
      handleAdChange("");
      return;
    }

    let digits = raw.replace(/\D/g, "");
    if (digits.length > 8) digits = digits.slice(0, 8);

    let formatted = digits;
    if (digits.length >= 7) {
      formatted = `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
    } else if (digits.length >= 5) {
      formatted = `${digits.slice(0, 4)}-${digits.slice(4)}`;
    }

    setBsTextValue(formatted);

    if (digits.length < 8) {
      setValidationError("");
      return;
    }

    const year = Number(digits.slice(0, 4));
    const month = Number(digits.slice(4, 6));
    const date = Number(digits.slice(6, 8));

    if (month < 1 || month > 12) {
      setValidationError("Invalid Nepali date.");
      return;
    }

    const monthIndex = month - 1;
    const totalDays = getBsDaysInMonth(year, monthIndex);
    if (date < 1 || date > totalDays) {
      setValidationError("Invalid Nepali date.");
      return;
    }

    const adValue = toAdFromBs(year, monthIndex, date);
    if (!adValue) {
      setValidationError("Invalid Nepali date.");
      return;
    }

    if (!isWithinRange(adValue, min, max)) {
      setValidationError("Selected date is outside the allowed range.");
      return;
    }

    setValidationError("");
    onChange(adValue);
  };

  const handleAdTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;

    if (!raw) {
      setAdTextValue("");
      setValidationError("");
      handleAdChange("");
      return;
    }

    let val = raw.replace(/\D/g, "");
    if (val.length > 8) val = val.slice(0, 8);

    let formatted = val;
    if (val.length >= 5) {
      formatted = `${val.slice(0, 2)}-${val.slice(2, 4)}-${val.slice(4)}`;
    } else if (val.length >= 3) {
      formatted = `${val.slice(0, 2)}-${val.slice(2)}`;
    }

    setAdTextValue(formatted);

    if (val.length === 8) {
      const dd = parseInt(val.slice(0, 2), 10);
      const mm = parseInt(val.slice(2, 4), 10);
      const yyyy = parseInt(val.slice(4, 8), 10);

      const isValidDate = dd > 0 && dd <= 31 && mm > 0 && mm <= 12 && yyyy >= 1000;

      if (isValidDate) {
        const dateStr = `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;

        if (!isWithinRange(dateStr, min, max)) {
          setValidationError("Selected date is outside the allowed range.");
        } else {
          setValidationError("");
          handleAdChange(dateStr);
        }
      } else {
        setValidationError("Invalid date.");
      }
    } else {
      setValidationError("");
    }
  };

  const calendarTrigger = (
    <Button
      type="button"
      variant="outline"
      size="icon"
      disabled={disabled}
      className="h-9 w-9 shrink-0"
      aria-label="Open calendar"
    >
      <CalendarIcon className="h-4 w-4" />
    </Button>
  );

  return (
    <div className={cn("space-y-2", className)}>
      {(!hideModeToggle || (allowClear && value)) && (
        <div className="flex items-center justify-between gap-2">
          {!hideModeToggle && (
            <div className="inline-flex items-center rounded-lg border border-gray-200 dark:border-gray-700 p-0.5">
              <Button
                type="button"
                size="sm"
                variant={mode === "AD" ? "default" : "ghost"}
                onClick={() => handleModeChange("AD")}
                disabled={disabled}
                className="h-7 rounded-md px-3 text-xs"
              >
                AD
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === "BS" ? "default" : "ghost"}
                onClick={() => handleModeChange("BS")}
                disabled={disabled}
                className="h-7 rounded-md px-3 text-xs"
              >
                BS
              </Button>
            </div>
          )}

          {allowClear && value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleAdChange("")}
              disabled={disabled}
              className="h-7 px-2 text-xs"
            >
              Clear
            </Button>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          placeholder={mode === "AD" ? "DD-MM-YYYY" : "YYYY-MM-DD"}
          value={mode === "AD" ? adTextValue : bsTextValue}
          onChange={mode === "AD" ? handleAdTextChange : handleBsTextChange}
          onBlur={onBlur}
          disabled={disabled}
          className={inputClassName}
        />
        {showCalendar && (
          <CalendarPopover
            mode={mode}
            value={value}
            min={min}
            max={max}
            disabled={disabled}
            onSelect={handleAdChange}
            trigger={calendarTrigger}
          />
        )}
      </div>

      {selectedLabels && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          AD: {selectedLabels.ad} | BS: {selectedLabels.bsEn} ({selectedLabels.bsNp})
        </p>
      )}

      {validationError && (
        <p className="text-xs text-red-500">{validationError}</p>
      )}
    </div>
  );
}
