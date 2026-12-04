"use client";

import { useCallback, useMemo, useState } from "react";
import { addDays, diffDays, todayKey } from "@/lib/calendar/day-key";

export const RANGE_PRESETS = [
  { days: 7, label: "Last 7 days" },
  { days: 30, label: "Last 30 days" },
  { days: 90, label: "Last 90 days" },
] as const;

const rangeForDays = (days: number) => {
  const to = todayKey();
  return { from: addDays(to, -(days - 1)), to };
};

/** A report's date window: preset chips plus free from/to, validated against `maxDays`. */
export const useReportRange = (defaultDays = 30, maxDays = 366) => {
  const [presetDays, setPresetDays] = useState<number | null>(defaultDays);
  const [range, setRange] = useState(() => rangeForDays(defaultDays));

  const applyPreset = useCallback((days: number) => {
    setPresetDays(days);
    setRange(rangeForDays(days));
  }, []);

  const setFrom = useCallback((from: string) => {
    setPresetDays(null);
    setRange((prev) => ({ ...prev, from }));
  }, []);

  const setTo = useCallback((to: string) => {
    setPresetDays(null);
    setRange((prev) => ({ ...prev, to }));
  }, []);

  const error = useMemo(() => {
    if (!range.from || !range.to || range.from > range.to) return "Pick a valid date range.";
    if (diffDays(range.from, range.to) + 1 > maxDays) return `Pick a range of ${maxDays} days or less.`;
    return null;
  }, [range, maxDays]);

  return { range, presetDays, applyPreset, setFrom, setTo, error };
};

export type ReportRange = ReturnType<typeof useReportRange>;
