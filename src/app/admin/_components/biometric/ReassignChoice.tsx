"use client";

import { memo } from "react";
import { DualDateInput } from "@/components/DualDateInput";
import type { ReassignFrom } from "@/service/attendance-device/api";
import { todayKey } from "@/lib/calendar";

export type ReassignMode = "today" | "date" | "all";

export interface ReassignValue {
  mode: ReassignMode;
  date: string;
}

export const defaultReassign = (): ReassignValue => ({ mode: "today", date: todayKey() });

export const toReassignFrom = (value: ReassignValue): ReassignFrom =>
  value.mode === "all" ? "all" : value.mode === "today" ? todayKey() : value.date;

const OPTIONS: Array<{ mode: ReassignMode; label: string; hint: string }> = [
  { mode: "today", label: "From today", hint: "Earlier punches stay with the previous person." },
  { mode: "date", label: "From a date", hint: "Punches before that date stay with the previous person." },
  { mode: "all", label: "All past punches", hint: "Every punch with this ID moves to the new person." },
];

/** D2: which of the previous holder's punches move with a device ID. */
export const ReassignChoice = memo(function ReassignChoice({
  value,
  onChange,
}: {
  value: ReassignValue;
  onChange: (value: ReassignValue) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium text-gray-900 dark:text-white">Which punches move?</legend>
      {OPTIONS.map((option) => (
        <label key={option.mode} className="flex cursor-pointer items-start gap-2 text-sm">
          <input
            type="radio"
            name="reassign"
            className="mt-1"
            checked={value.mode === option.mode}
            onChange={() => onChange({ ...value, mode: option.mode })}
          />
          <span>
            <span className="font-medium text-gray-900 dark:text-white">{option.label}</span>
            <span className="block text-xs text-gray-500">{option.hint}</span>
          </span>
        </label>
      ))}
      {value.mode === "date" && (
        <DualDateInput
          value={value.date}
          onChange={(date) => onChange({ ...value, date })}
          max={todayKey()}
          allowClear={false}
          inputClassName="w-44"
        />
      )}
    </fieldset>
  );
});
