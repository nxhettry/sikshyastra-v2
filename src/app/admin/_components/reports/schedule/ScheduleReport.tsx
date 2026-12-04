"use client";

import { memo, useMemo, useState } from "react";
import { useScheduleReport } from "@/hooks/useReports";
import { useClassOptions, useTeacherOptions } from "@/hooks/useSelectOptions";
import type { ScheduleReport as ScheduleData, ScheduleReportFilters } from "@/service/reports/api";
import { ChartCard, ColumnChart, EmptyNote, FlagLabel, RankedBars, StatGrid, StatTile } from "../shared/charts";
import { ALL, FilterSelect, ReportShell, filterValue, reportNotice } from "../shared/ReportShell";
import { formatDayLong } from "../shared/report-format";
import { ClassScheduleTable, TeacherLoadTable } from "./ScheduleTables";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "teachers", label: "Teachers" },
  { id: "classes", label: "Classes" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const ScheduleOverview = memo(function ScheduleOverview({ data }: { data: ScheduleData }) {
  const { summary } = data;
  const dayColumns = useMemo(
    () =>
      data.days.map((day) => ({
        key: day.label,
        axisLabel: day.label.slice(0, 3),
        value: day.count,
        tooltip: `${day.label} · ${day.count} period${day.count === 1 ? "" : "s"}`,
      })),
    [data.days],
  );
  const subjectTotal = useMemo(() => data.subjects.reduce((sum, subject) => sum + subject.count, 0), [data.subjects]);
  const attention = summary.unstaffed + summary.conflicts;

  return (
    <div className="space-y-4">
      <StatGrid>
        <StatTile
          label="Periods per week"
          value={summary.periods.toLocaleString()}
          sub={`${summary.teachingHours} teaching hours`}
        />
        <StatTile
          label="Teachers scheduled"
          value={summary.teachers.toLocaleString()}
          sub={summary.avgPeriodsPerTeacher != null ? `${summary.avgPeriodsPerTeacher} periods each on average` : undefined}
        />
        <StatTile label="Classes with a routine" value={summary.classes.toLocaleString()} />
        <StatTile
          label="Needs attention"
          value={attention.toLocaleString()}
          sub={`${summary.unstaffed} without teacher or subject · ${summary.conflicts} clash${summary.conflicts === 1 ? "" : "es"}`}
        />
      </StatGrid>

      <ChartCard
        title="Teacher clashes"
        subtitle="The same teacher booked into overlapping periods on the same day"
      >
        {data.conflicts.length === 0 ? (
          <EmptyNote>
            <FlagLabel tone="good">No clashes found.</FlagLabel>
          </EmptyNote>
        ) : (
          <ul className="space-y-2 text-sm">
            {data.conflicts.map((conflict, index) => (
              <li key={index} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <FlagLabel tone="critical">{conflict.teacherName}</FlagLabel>
                <span className="text-gray-600 dark:text-gray-300">
                  {conflict.day}: {conflict.first.classLabel} ({conflict.first.time}) overlaps{" "}
                  {conflict.second.classLabel} ({conflict.second.time})
                </span>
              </li>
            ))}
          </ul>
        )}
      </ChartCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Periods by day" subtitle="How the week's teaching is spread">
          <ColumnChart columns={dayColumns} hint="Hover a day for details" />
        </ChartCard>
        <ChartCard title="Periods by subject" subtitle="Weekly periods per subject">
          <RankedBars items={data.subjects} total={subjectTotal} limit={10} emptyText="No periods scheduled." />
        </ChartCard>
      </div>
    </div>
  );
});

const IdleTeachers = memo(function IdleTeachers({ teachers }: { teachers: ScheduleData["idleTeachers"] }) {
  if (teachers.length === 0) return null;
  return (
    <ChartCard title="Teachers without periods" subtitle="Active teachers not on any routine in force">
      <ul className="flex flex-wrap gap-2">
        {teachers.map((teacher) => (
          <li
            key={teacher.teacherId}
            className="rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-700 dark:border-gray-700 dark:text-gray-300"
          >
            {teacher.name}
          </li>
        ))}
      </ul>
    </ChartCard>
  );
});

export function ScheduleReport({ onBack }: { onBack: () => void }) {
  const [classId, setClassId] = useState(ALL);
  const [teacherId, setTeacherId] = useState(ALL);
  const [tab, setTab] = useState<TabId>("overview");

  const { options: classes, labelById } = useClassOptions();
  const { options: teachers } = useTeacherOptions();
  const teacherOptions = useMemo(() => teachers.map((t) => ({ id: t.id, label: t.name })), [teachers]);

  const filters = useMemo<ScheduleReportFilters>(
    () => ({ classId: filterValue(classId), teacherId: filterValue(teacherId) }),
    [classId, teacherId],
  );
  const { data, isLoading, isFetching, error } = useScheduleReport(filters);

  const meta = useMemo(() => {
    const parts = [data ? `As of ${data.asOf}` : ""];
    if (classId !== ALL) parts.push(`Class: ${labelById.get(classId) ?? ""}`);
    if (teacherId !== ALL) parts.push(`Teacher: ${teachers.find((t) => t.id === teacherId)?.name ?? ""}`);
    return parts.join("  |  ");
  }, [data, classId, teacherId, labelById, teachers]);

  return (
    <ReportShell
      title="Schedule Report"
      description="Weekly teaching load, coverage and clashes from the routines in force"
      onBack={onBack}
      isFetching={isFetching}
      tabs={[...TABS]}
      activeTab={tab}
      onTabChange={setTab}
      isLoading={isLoading}
      notice={reportNotice({ error, hasData: !!data, isLoading, failure: "Could not load the schedule report." })}
      filters={
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <FilterSelect value={classId} onChange={setClassId} allLabel="All classes" options={classes} />
          <FilterSelect value={teacherId} onChange={setTeacherId} allLabel="All teachers" options={teacherOptions} />
        </div>
      }
    >
      {data && (
        <div className="space-y-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Based on the routines in force on {formatDayLong(data.asOf)}.
          </p>
          {tab === "overview" ? (
            <ScheduleOverview data={data} />
          ) : tab === "teachers" ? (
            <>
              <ChartCard title="Teacher load">
                <TeacherLoadTable rows={data.teachers} meta={meta} />
              </ChartCard>
              <IdleTeachers teachers={data.idleTeachers} />
            </>
          ) : (
            <ChartCard title="Class coverage">
              <ClassScheduleTable rows={data.classes} meta={meta} />
            </ChartCard>
          )}
        </div>
      )}
    </ReportShell>
  );
}
