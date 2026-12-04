"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { Loader2, Lock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import { useCourseSessions, useSaveCourseSession } from "@/hooks/useCourseSessions";
import { usePermission } from "@/hooks/usePermission";
import { toDayKey } from "@/lib/calendar";
import {
  sessionDraftError,
  sessionInputOf,
  type SessionDraft,
} from "@/lib/fee-structure";
import type { CourseSession } from "@/service/accounting/api";
import { SessionFields } from "./SessionFields";

const CURRENT = "__current__";

type YearOption = { id: string; title: string };

const draftOf = (session: CourseSession): SessionDraft => ({
  cycle: session.cycle,
  startDate: toDayKey(session.startDate) ?? "",
  endDate: toDayKey(session.endDate) ?? "",
  semesters: session.semesters,
});

/** Remounts a row when the saved session changes, resetting its draft. */
const versionOf = (s: CourseSession) =>
  [s.courseId, s.cycle, s.startDate, s.endDate, JSON.stringify(s.semesters), s.locked].join("|");

interface RowProps {
  session: CourseSession;
  academicYearId: string;
  canManage: boolean;
}

const CourseSessionRow = memo(function CourseSessionRow({
  session,
  academicYearId,
  canManage,
}: RowProps) {
  const saved = useMemo(() => draftOf(session), [session]);
  const [draft, setDraft] = useState(saved);
  const save = useSaveCourseSession();
  const { mutate } = save;

  const dirty = useMemo(
    () => JSON.stringify(sessionInputOf(draft)) !== JSON.stringify(sessionInputOf(saved)),
    [draft, saved],
  );
  const invalid = sessionDraftError(draft) !== null;
  const editable = canManage && !session.locked;

  const submit = useCallback(
    () => mutate({ courseId: session.courseId, academicYearId, ...sessionInputOf(draft) }),
    [mutate, session.courseId, academicYearId, draft],
  );
  const reset = useCallback(() => setDraft(saved), [saved]);

  return (
    <div className="space-y-3 rounded-lg border border-gray-100 p-4 dark:border-gray-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{session.title}</p>
          <Badge variant="outline" className="text-[10px]">
            {session.isCustom ? "Custom session" : "Follows academic year"}
          </Badge>
        </div>
        {session.locked ? (
          <span className="inline-flex items-center gap-1 text-xs text-amber-700">
            <Lock className="h-3 w-3" /> Billed this year. Change it next year.
          </span>
        ) : (
          <span className="text-xs text-gray-500">Can be changed until the first bill</span>
        )}
      </div>

      <SessionFields value={draft} onChange={setDraft} disabled={!editable || save.isPending} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-gray-500">
          Late joiners are billed from the session start.
        </p>
        {editable && dirty && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={reset} disabled={save.isPending}>
              Reset
            </Button>
            <Button size="sm" onClick={submit} disabled={invalid || save.isPending} className="gap-1">
              {save.isPending && <Loader2 className="h-3 w-3 animate-spin" />}
              Save
            </Button>
          </div>
        )}
      </div>
    </div>
  );
});

export function CourseSessionsCard() {
  const { has } = usePermission();
  const canManage = has("accounting:fee_rules:manage");
  const [yearId, setYearId] = useState(CURRENT);

  const { data: yearsResponse } = useAcademicYears();
  const years: YearOption[] = useMemo(
    () => (yearsResponse?.data ?? []).map((y: YearOption) => ({ id: y.id, title: y.title })),
    [yearsResponse],
  );
  const { data, isLoading } = useCourseSessions(yearId === CURRENT ? undefined : yearId);
  const academicYear = data?.academicYear;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
            Course sessions &amp; billing
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Each course&apos;s session within the academic year and how often it is billed.
            Bills start at the session start and stop at its end; scholarship periods follow
            the same cycles.
          </p>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Academic year</Label>
          <Select value={yearId} onValueChange={setYearId}>
            <SelectTrigger className="h-8 w-48 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={CURRENT}>
                {academicYear && yearId === CURRENT ? academicYear.title : "Current year"}
              </SelectItem>
              {years.map((y) => (
                <SelectItem key={y.id} value={y.id}>
                  {y.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <p className="flex items-center gap-1 text-xs text-gray-400">
          <Loader2 className="h-3 w-3 animate-spin" /> Loading courses…
        </p>
      ) : !academicYear ? (
        <p className="text-xs text-gray-500">Create an academic year first.</p>
      ) : data.courses.length === 0 ? (
        <p className="text-xs text-gray-500">No active courses.</p>
      ) : (
        <div className="space-y-3">
          {data.courses.map((session) => (
            <CourseSessionRow
              key={versionOf(session)}
              session={session}
              academicYearId={academicYear.id}
              canManage={canManage}
            />
          ))}
        </div>
      )}
    </div>
  );
}
