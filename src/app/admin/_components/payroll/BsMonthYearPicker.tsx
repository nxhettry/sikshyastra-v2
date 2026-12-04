"use client";

import { BS_MONTHS_EN } from "@/lib/calendar-date";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

interface BsMonthYearPickerProps {
  bsYear: number;
  bsMonth: number;
  onChange: (value: { bsYear: number; bsMonth: number }) => void;
}

export function BsMonthYearPicker({ bsYear, bsMonth, onChange }: BsMonthYearPickerProps) {
  return (
    <div className="flex gap-2">
      <Select
        value={String(bsMonth)}
        onValueChange={(value) => onChange({ bsYear, bsMonth: Number(value) })}
      >
        <SelectTrigger className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {BS_MONTHS_EN.map((label, index) => (
            <SelectItem key={label} value={String(index + 1)}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        type="number"
        className="w-24"
        value={bsYear}
        onChange={(e) => onChange({ bsYear: Number(e.target.value) || bsYear, bsMonth })}
      />
    </div>
  );
}
