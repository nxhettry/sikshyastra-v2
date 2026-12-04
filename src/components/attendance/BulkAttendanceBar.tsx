"use client";

import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ATTENDANCE_STATUS_LABELS,
  ATTENDANCE_STATUS_OPTIONS,
  AttendanceStatusOption,
} from "./attendance-status";

interface BulkAttendanceBarProps {
  selectedCount: number;
  status: AttendanceStatusOption | "";
  onStatusChange: (status: AttendanceStatusOption) => void;
  onApply: () => void;
  onClear: () => void;
  isApplying: boolean;
}

export function BulkAttendanceBar({
  selectedCount,
  status,
  onStatusChange,
  onApply,
  onClear,
  isApplying,
}: BulkAttendanceBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-teal-200 bg-teal-50 p-3 dark:border-teal-800 dark:bg-teal-900/30 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm font-medium text-teal-800 dark:text-teal-200">
        {selectedCount} selected
      </p>
      <div className="flex items-center gap-2">
        <Select value={status} onValueChange={(value) => onStatusChange(value as AttendanceStatusOption)}>
          <SelectTrigger className="h-9 w-40">
            <SelectValue placeholder="Set status to..." />
          </SelectTrigger>
          <SelectContent>
            {ATTENDANCE_STATUS_OPTIONS.map((option) => (
              <SelectItem key={option} value={option}>
                {ATTENDANCE_STATUS_LABELS[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={onApply} disabled={!status || isApplying} className="gap-2">
          {isApplying && <Loader2 className="h-4 w-4 animate-spin" />}
          Apply to selected
        </Button>
        <Button size="sm" variant="ghost" onClick={onClear} disabled={isApplying} className="gap-1">
          <X className="h-4 w-4" />
          Clear
        </Button>
      </div>
    </div>
  );
}
