"use client";

import { memo, type ReactNode } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DualDateRangeInput } from "@/components/DualDateRangeInput";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { RANGE_PRESETS, type ReportRange } from "./useReportRange";

export const ALL = "all";

export type ReportNotice = { tone: "info" | "error"; text: string } | null;

/** What to show instead of the report body, in priority order; null renders the report. */
export const reportNotice = (state: {
  prompt?: string | null;
  invalid?: string | null;
  error?: unknown;
  hasData: boolean;
  isLoading: boolean;
  failure: string;
}): ReportNotice => {
  if (state.prompt) return { tone: "info", text: state.prompt };
  if (state.invalid) return { tone: "error", text: state.invalid };
  if (state.error || (!state.isLoading && !state.hasData)) {
    return { tone: "error", text: (state.error as Error | null)?.message || state.failure };
  }
  return null;
};

export interface ReportTab<T extends string> {
  id: T;
  label: string;
}

interface ReportShellProps<T extends string> {
  title: string;
  description: string;
  onBack: () => void;
  /** Background refresh indicator once data is on screen. */
  isFetching?: boolean;
  /** Filter controls, laid out in one card above the content. */
  filters: ReactNode;
  tabs?: ReportTab<T>[];
  activeTab?: T;
  onTabChange?: (tab: T) => void;
  /** Shown instead of the content: a prompt ("Pick an exam"), a validation message, or a fetch error. */
  notice?: ReportNotice;
  isLoading: boolean;
  children: ReactNode;
}

export function ReportShell<T extends string>({
  title,
  description,
  onBack,
  isFetching,
  filters,
  tabs,
  activeTab,
  onTabChange,
  notice,
  isLoading,
  children,
}: ReportShellProps<T>) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <Button variant="outline" size="icon" onClick={onBack} aria-label="Back to reports">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{description}</p>
        </div>
        {isFetching && !isLoading && <Loader2 className="mt-2 h-4 w-4 animate-spin text-gray-400" />}
      </div>

      <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        {filters}
      </div>

      {tabs && tabs.length > 1 && (
        <div className="flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-gray-800">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange?.(tab.id)}
              className={cn(
                "whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {notice ? (
        <p
          className={cn(
            "rounded-xl border p-4 text-sm",
            notice.tone === "error"
              ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
              : "border-dashed border-gray-300 text-gray-500 dark:border-gray-700 dark:text-gray-400",
          )}
        >
          {notice.text}
        </p>
      ) : isLoading ? (
        <div className="flex h-60 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : (
        children
      )}
    </div>
  );
}

/** Preset chips and from/to inputs bound to useReportRange. */
export const RangeFilter = memo(function RangeFilter({ range }: { range: ReportRange }) {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {RANGE_PRESETS.map((preset) => (
          <button
            key={preset.days}
            onClick={() => range.applyPreset(preset.days)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              range.presetDays === preset.days
                ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900"
                : "border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800",
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <DualDateRangeInput
        from={range.range.from}
        to={range.range.to}
        onChangeFrom={range.setFrom}
        onChangeTo={range.setTo}
      />
    </>
  );
});

interface FilterSelectProps {
  value: string;
  onChange: (value: string) => void;
  /** Adds an "All …" first option bound to the ALL sentinel; omit for a required pick. */
  allLabel?: string;
  placeholder?: string;
  options: { id: string; label: string }[];
  disabled?: boolean;
}

export const FilterSelect = memo(function FilterSelect({
  value,
  onChange,
  allLabel,
  placeholder,
  options,
  disabled,
}: FilterSelectProps) {
  return (
    <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder ?? allLabel} />
      </SelectTrigger>
      <SelectContent>
        {allLabel && <SelectItem value={ALL}>{allLabel}</SelectItem>}
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
});

/** Turns an ALL sentinel back into "no filter". */
export const filterValue = (value: string) => (value === ALL ? undefined : value);
