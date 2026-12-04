"use client";

import { useYearOptions, type YearOption } from "@/hooks/useYearOptions";
import { SearchSelect } from "@/components/SearchSelect";

type Props = {
  /** The leaf value — a section id when the class has sections, otherwise the class id. */
  value: string;
  onChange: (option: YearOption | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "md";
  invalid?: boolean;
  enabled?: boolean;
  /** Also offer "(All Sections)" of a class as a pickable option — for filters, not placement. */
  includeWholeClass?: boolean;
};

/**
 * Single input replacing the Academic Year / Batch / Class / Section
 * cascade: pick a class (or one of its sections) and everything else is
 * already known from that one choice.
 */
export function YearSelect({
  value,
  onChange,
  placeholder = "Select year",
  disabled,
  className,
  size,
  invalid,
  enabled,
  includeWholeClass,
}: Props) {
  const { options, isLoading } = useYearOptions({ enabled, includeWholeClass });

  return (
    <SearchSelect
      value={value}
      onChange={(_next, option) => onChange((option as YearOption | null) ?? null)}
      options={options}
      placeholder={isLoading ? "Loading…" : placeholder}
      emptyLabel="No classes found."
      disabled={disabled || isLoading}
      className={className}
      size={size}
      invalid={invalid}
    />
  );
}
