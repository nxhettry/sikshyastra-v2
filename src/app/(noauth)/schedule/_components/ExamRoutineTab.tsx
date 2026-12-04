"use client";

import { memo, useMemo } from "react";
import { ChevronDown, ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useExamRoutines } from "@/hooks/useExam";
import { formatBs, todayAd } from "@/lib/bs-format";
import { cn } from "@/lib/utils";
import type { ExamRoutineItem, ExamRoutineRow } from "@/service/exam/api";
import { EmptyState, ListSkeleton } from "./ScheduleStates";

type ExamPhase = "ongoing" | "upcoming" | "completed";

const PHASE_BADGE: Record<ExamPhase, { label: string; className: string }> = {
  ongoing: { label: "Ongoing", className: "bg-emerald-600 text-white" },
  upcoming: { label: "Upcoming", className: "bg-blue-600 text-white" },
  completed: { label: "Completed", className: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
};

const EXAM_TYPE_LABELS: Record<string, string> = {
  TERMINAL: "Terminal",
  FINAL: "Final",
  PRE_BOARD: "Pre-board",
  UNIT_TEST: "Unit test",
  OTHER: "Exam",
};

const formatAd = (isoDate: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${isoDate.slice(0, 10)}T00:00:00`).toLocaleDateString("en-US", options);

const phaseOf = (item: ExamRoutineItem, today: string): ExamPhase => {
  if (item.exam.startDate.slice(0, 10) > today) return "upcoming";
  if (item.exam.endDate.slice(0, 10) < today) return "completed";
  return "ongoing";
};

const ExamRow = memo(function ExamRow({ row, isToday }: { row: ExamRoutineRow; isToday: boolean }) {
  const time = row.startTime && row.endTime ? `${row.startTime} – ${row.endTime}` : row.startTime;
  return (
    <div
      className={cn(
        "flex items-center gap-4 px-4 py-3",
        isToday && "bg-blue-50/70 dark:bg-blue-950/30"
      )}
    >
      <div className="w-16 shrink-0">
        <p className="text-[10px] font-medium uppercase text-gray-400 dark:text-gray-500">
          {formatAd(row.examDate, { weekday: "short" })}
        </p>
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          {formatAd(row.examDate, { month: "short", day: "numeric" })}
        </p>
        <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate">{formatBs(row.examDate)}</p>
      </div>
      <div className="flex-1 min-w-0">
        {row.isHoliday ? (
          <p className="text-sm italic text-gray-400 dark:text-gray-500">No exam</p>
        ) : (
          <>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
              {row.subjectName ?? "Subject"}
              {row.subjectCode && (
                <span className="ml-1.5 text-[10px] font-medium text-blue-600 dark:text-blue-400">
                  {row.subjectCode}
                </span>
              )}
            </p>
            {(time || row.room) && (
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {[time, row.room && `Room ${row.room}`].filter(Boolean).join(" · ")}
              </p>
            )}
          </>
        )}
      </div>
      {isToday && <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">TODAY</span>}
    </div>
  );
});

const ExamCard = memo(function ExamCard({
  item,
  phase,
  today,
  showClassLabels,
}: {
  item: ExamRoutineItem;
  phase: ExamPhase;
  today: string;
  showClassLabels: boolean;
}) {
  const badge = PHASE_BADGE[phase];
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
      <div className="px-4 pt-4 pb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-gray-900 dark:text-gray-100 truncate">{item.exam.title}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {EXAM_TYPE_LABELS[item.exam.examType] ?? "Exam"} ·{" "}
            {formatAd(item.exam.startDate, { month: "short", day: "numeric" })} –{" "}
            {formatAd(item.exam.endDate, { month: "short", day: "numeric" })}
          </p>
        </div>
        <Badge className={cn("shrink-0 border-0", badge.className)}>{badge.label}</Badge>
      </div>
      {item.classes.map((cls) => (
        <div key={cls.classSectionId} className="border-t border-gray-100 dark:border-gray-800">
          {showClassLabels && (
            <p className="px-4 pt-3 text-xs font-semibold text-gray-500 dark:text-gray-400">
              {cls.classLabel}
            </p>
          )}
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {cls.rows.map((row) => (
              <ExamRow key={row.examDate} row={row} isToday={row.examDate.slice(0, 10) === today} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
});

interface ExamRoutineTabProps {
  /** Staff pick a class; students/parents omit it and get their own class. */
  classSectionId?: string;
  enabled?: boolean;
}

export const ExamRoutineTab = memo(function ExamRoutineTab({
  classSectionId,
  enabled = true,
}: ExamRoutineTabProps) {
  const { data, isLoading } = useExamRoutines(classSectionId, enabled);
  const today = todayAd();

  const { current, past, showClassLabels } = useMemo(() => {
    const withPhase = (data?.items ?? []).map((item) => ({ item, phase: phaseOf(item, today) }));
    return {
      current: withPhase
        .filter((e) => e.phase !== "completed")
        .sort((a, b) => a.item.exam.startDate.localeCompare(b.item.exam.startDate)),
      past: withPhase.filter((e) => e.phase === "completed"),
      showClassLabels: withPhase.some((e) => e.item.classes.length > 1),
    };
  }, [data, today]);

  if (!enabled) return null;
  if (isLoading) return <ListSkeleton />;
  if (current.length === 0 && past.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No exam routines yet"
        hint="Exam timetables appear here once they're finalized"
      />
    );
  }

  return (
    <div className="space-y-4">
      {current.map(({ item, phase }) => (
        <ExamCard key={item.exam.id} item={item} phase={phase} today={today} showClassLabels={showClassLabels} />
      ))}
      {past.length > 0 && (
        <details className="group" open={current.length === 0}>
          <summary className="flex items-center justify-between cursor-pointer list-none px-1 py-2 text-sm font-semibold text-gray-500 dark:text-gray-400">
            Past exams ({past.length})
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-4 pt-2">
            {past.map(({ item, phase }) => (
              <ExamCard key={item.exam.id} item={item} phase={phase} today={today} showClassLabels={showClassLabels} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
});
