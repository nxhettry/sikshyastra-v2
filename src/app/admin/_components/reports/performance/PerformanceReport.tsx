"use client";

import { memo, useMemo, useState } from "react";
import { Trophy } from "lucide-react";
import { usePerformanceExams, usePerformanceReport } from "@/hooks/useReports";
import { useClassOptions } from "@/hooks/useSelectOptions";
import type { PerformanceReport as PerformanceData, PerformanceReportFilters } from "@/service/reports/api";
import { ChartCard, EmptyNote, RankedBars, StatGrid, StatTile } from "../shared/charts";
import { ALL, FilterSelect, ReportShell, filterValue, reportNotice } from "../shared/ReportShell";
import { formatPct } from "../shared/report-format";
import { AtRiskTable, ClassPerformanceTable, SubjectPerformanceTable } from "./PerformanceTables";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "classes", label: "Classes" },
  { id: "subjects", label: "Subjects" },
  { id: "students", label: "Needs support" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const PerformanceOverview = memo(function PerformanceOverview({ data }: { data: PerformanceData }) {
  const { summary } = data;
  const gradeTotal = useMemo(() => data.grades.reduce((sum, grade) => sum + grade.count, 0), [data.grades]);

  return (
    <div className="space-y-4">
      {!data.exam.published && (
        <p className="text-xs text-[#c98a00] dark:text-[#fbb315]">
          Results for this exam are not published yet, so marks may still change.
        </p>
      )}
      <StatGrid>
        <StatTile label="Students" value={summary.students.toLocaleString()} sub={`${summary.subjects} subjects`} />
        <StatTile label="Average score" value={formatPct(summary.avgPct)} sub={`Highest ${formatPct(summary.highestPct)}`} />
        <StatTile label="Pass rate" value={formatPct(summary.passRate)} sub="Passed every subject they sat" />
        <StatTile
          label="Did not pass"
          value={summary.failed.toLocaleString()}
          sub={`${summary.withAbsence} missed at least one subject`}
        />
      </StatGrid>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Grade distribution" subtitle="Subject grades awarded, best first">
          <RankedBars items={data.grades} total={gradeTotal} limit={12} emptyText="No grades recorded for this exam." />
        </ChartCard>
        <ChartCard title="Top students" subtitle="By overall percentage">
          {data.toppers.length === 0 ? (
            <EmptyNote>No marks entered yet.</EmptyNote>
          ) : (
            <ol className="space-y-2">
              {data.toppers.map((student) => (
                <li key={student.studentId} className="flex items-center gap-3 text-sm">
                  <span className="w-6 shrink-0 text-right tabular-nums text-gray-500">
                    {student.rank === 1 ? <Trophy className="ml-auto h-4 w-4 text-[#c98a00]" /> : `${student.rank}.`}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium text-gray-900 dark:text-gray-100">{student.name}</span>
                  <span className="shrink-0 text-xs text-gray-500">{student.classLabel}</span>
                  <span className="w-14 shrink-0 text-right font-semibold tabular-nums">{formatPct(student.pct)}</span>
                </li>
              ))}
            </ol>
          )}
        </ChartCard>
      </div>
    </div>
  );
});

export function PerformanceReport({ onBack }: { onBack: () => void }) {
  const [examId, setExamId] = useState("");
  const [classId, setClassId] = useState(ALL);
  const [tab, setTab] = useState<TabId>("overview");

  const { data: examsData, isLoading: examsLoading } = usePerformanceExams();
  const { options: classes, labelById } = useClassOptions();

  const exams = useMemo(
    () =>
      (examsData?.exams ?? []).map((exam) => ({
        id: exam.id,
        label: `${exam.title} · ${exam.academicYear}${exam.published ? "" : " (unpublished)"}`,
      })),
    [examsData],
  );
  // Default to the most recent exam once the list arrives.
  const activeExamId = examId || exams[0]?.id || "";

  const filters = useMemo<PerformanceReportFilters | null>(
    () => (activeExamId ? { examId: activeExamId, classId: filterValue(classId) } : null),
    [activeExamId, classId],
  );
  const { data, isLoading, isFetching, error } = usePerformanceReport(filters);

  const meta = useMemo(() => {
    const parts = [exams.find((exam) => exam.id === activeExamId)?.label ?? ""];
    if (classId !== ALL) parts.push(`Class: ${labelById.get(classId) ?? ""}`);
    return parts.join("  |  ");
  }, [exams, activeExamId, classId, labelById]);

  const prompt = examsLoading
    ? null
    : exams.length === 0
      ? "No exam has results yet. Marks entered in Exam & Result Management will appear here."
      : null;

  return (
    <ReportShell
      title="Performance Report"
      description="Exam results by class, subject and student"
      onBack={onBack}
      isFetching={isFetching}
      tabs={[...TABS]}
      activeTab={tab}
      onTabChange={setTab}
      isLoading={examsLoading || isLoading}
      notice={reportNotice({
        prompt,
        error,
        hasData: !!data,
        isLoading: examsLoading || isLoading,
        failure: "Could not load the performance report.",
      })}
      filters={
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <FilterSelect
            value={activeExamId}
            onChange={setExamId}
            placeholder="Pick an exam"
            options={exams}
            disabled={exams.length === 0}
          />
          <FilterSelect value={classId} onChange={setClassId} allLabel="All classes" options={classes} />
        </div>
      }
    >
      {data &&
        (tab === "overview" ? (
          <PerformanceOverview data={data} />
        ) : tab === "classes" ? (
          <ClassPerformanceTable rows={data.classes} meta={meta} />
        ) : tab === "subjects" ? (
          <SubjectPerformanceTable rows={data.subjects} meta={meta} />
        ) : (
          <AtRiskTable rows={data.atRisk} total={data.atRiskTotal} meta={meta} />
        ))}
    </ReportShell>
  );
}
