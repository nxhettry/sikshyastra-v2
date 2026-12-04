"use client";

import { memo, useCallback, useMemo } from "react";

import { DualDateInput } from "@/components/DualDateInput";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  evenSemesters,
  formatMonth,
  formatMonthRange,
  monthKeyOf,
  sessionEndMonthOf,
  monthsInRange,
  patchSessionDraft,
  semestersFromStarts,
  sessionDraftError,
  type SessionDraft,
} from "@/lib/fee-structure";
import type { BillingCycle, MonthRange } from "@/service/accounting/api";
import { CycleSelect } from "./BillingSelects";

const SEMESTER_COUNTS = [2, 3, 4];

interface SemesterEditorProps {
  sessionStart: string;
  sessionEnd: string;
  semesters: MonthRange[];
  disabled?: boolean;
  onChange: (semesters: MonthRange[]) => void;
}

const SemesterEditor = memo(function SemesterEditor({
  sessionStart,
  sessionEnd,
  semesters,
  disabled,
  onChange,
}: SemesterEditorProps) {
  const months = useMemo(() => monthsInRange(sessionStart, sessionEnd), [sessionStart, sessionEnd]);
  const starts = useMemo(() => semesters.map((s) => s.start), [semesters]);

  const setCount = useCallback(
    (count: string) => onChange(evenSemesters(sessionStart, sessionEnd, Number(count))),
    [onChange, sessionStart, sessionEnd],
  );

  const setStart = useCallback(
    (index: number, month: string) => {
      const next = [...starts];
      next[index] = month;
      onChange(semestersFromStarts(next, sessionEnd));
    },
    [onChange, starts, sessionEnd],
  );

  return (
    <div className="space-y-2 rounded-md border border-dashed border-gray-200 p-3 dark:border-gray-700">
      <div className="flex items-center gap-2">
        <Label className="text-xs">Semesters</Label>
        <Select value={String(semesters.length)} onValueChange={setCount} disabled={disabled}>
          <SelectTrigger className="h-8 w-20 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SEMESTER_COUNTS.filter((n) => n <= months.length).map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        {semesters.map((semester, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 text-xs">
            <span className="w-20 text-gray-500">Semester {i + 1}</span>
            {i === 0 ? (
              <span className="text-gray-700 dark:text-gray-300">{formatMonthRange(semester)}</span>
            ) : (
              <>
                <span className="text-gray-500">starts</span>
                <Select
                  value={semester.start}
                  onValueChange={(v) => setStart(i, v)}
                  disabled={disabled}
                >
                  <SelectTrigger className="h-7 w-32 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {months
                      .filter((m) => m > starts[i - 1] && (i + 1 >= starts.length || m < starts[i + 1]))
                      .map((m) => (
                        <SelectItem key={m} value={m}>
                          {formatMonth(m)}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <span className="text-gray-400">ends {formatMonth(semester.end)}</span>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
});

interface SessionFieldsProps {
  value: SessionDraft;
  onChange: (value: SessionDraft) => void;
  disabled?: boolean;
}

/** Billing cycle, session dates and (for semester billing) the semester split. */
export const SessionFields = memo(function SessionFields({
  value,
  onChange,
  disabled,
}: SessionFieldsProps) {
  const patch = useCallback(
    (change: Partial<SessionDraft>) => onChange(patchSessionDraft(value, change)),
    [onChange, value],
  );
  const setCycle = useCallback((cycle: BillingCycle) => patch({ cycle }), [patch]);
  const setStartDate = useCallback((startDate: string) => patch({ startDate }), [patch]);
  const setEndDate = useCallback((endDate: string) => patch({ endDate }), [patch]);
  const setSemesters = useCallback((semesters: MonthRange[]) => patch({ semesters }), [patch]);

  const error = sessionDraftError(value);
  const showSemesters = value.cycle === "SEMESTER" && !error && value.semesters.length > 0;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label className="text-xs">Billed</Label>
          <CycleSelect value={value.cycle} onChange={setCycle} disabled={disabled} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Session starts</Label>
          <DualDateInput
            value={value.startDate}
            onChange={setStartDate}
            max={value.endDate || undefined}
            disabled={disabled}
            allowClear={false}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Session ends</Label>
          <DualDateInput
            value={value.endDate}
            onChange={setEndDate}
            min={value.startDate || undefined}
            disabled={disabled}
            allowClear={false}
          />
        </div>
      </div>
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : (
        showSemesters && (
          <SemesterEditor
            sessionStart={monthKeyOf(value.startDate)}
            sessionEnd={sessionEndMonthOf(value.endDate)}
            semesters={value.semesters}
            disabled={disabled}
            onChange={setSemesters}
          />
        )
      )}
    </div>
  );
});
