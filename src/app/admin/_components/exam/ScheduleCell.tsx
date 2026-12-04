"use client";

import { memo, useCallback } from "react";
import { SearchSelect, type SearchSelectOption } from "@/components/SearchSelect";

type Props = {
  date: string;
  value: string;
  options: SearchSelectOption[];
  invalid?: boolean;
  onChange: (date: string, value: string) => void;
};

function ScheduleCellInner({ date, value, options, invalid, onChange }: Props) {
  // Bind the cell's own date so the row-level handler stays cell-agnostic.
  const handle = useCallback(
    (next: string) => onChange(date, next),
    [date, onChange],
  );

  return (
    <SearchSelect
      value={value}
      onChange={handle}
      options={options}
      placeholder="Pick subject…"
      emptyLabel="No subjects for this class."
      size="sm"
      invalid={invalid}
    />
  );
}

export const ScheduleCell = memo(ScheduleCellInner);
