"use client";

import { useCallback, useMemo, useState } from "react";
import { useLogbookAnalytics } from "@/hooks/useLogbook";
import { useSubjects } from "@/hooks/useSubject";
import { useClassOptions, useTeacherOptions } from "@/hooks/useSelectOptions";
import type { LogbookAnalyticsFilters } from "@/service/logbook/api";
import { ALL, FilterSelect, RangeFilter, ReportShell, filterValue, reportNotice } from "../shared/ReportShell";
import { useReportRange } from "../shared/useReportRange";
import { OverviewTab } from "./OverviewTab";
import { TeachersTab } from "./TeachersTab";
import { ComplianceTab } from "./ComplianceTab";
import { SyllabusTab } from "./SyllabusTab";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "teachers", label: "Teachers" },
  { id: "compliance", label: "Compliance" },
  { id: "syllabus", label: "Syllabus coverage" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function LogbookReport({ onBack }: { onBack: () => void }) {
  const range = useReportRange(30);
  const [teacherId, setTeacherId] = useState(ALL);
  const [classId, setClassId] = useState(ALL);
  const [subjectId, setSubjectId] = useState(ALL);
  const [tab, setTab] = useState<TabId>("overview");

  const { options: teachers } = useTeacherOptions();
  const { options: classes, labelById: classLabelById } = useClassOptions();
  const { data: subjectsData } = useSubjects();

  const teacherOptions = useMemo(() => teachers.map((t) => ({ id: t.id, label: t.name })), [teachers]);

  const subjects = useMemo(() => {
    const selected = classes.find((c) => c.id === classId);
    const allowed = selected ? new Set([selected.id, selected.parentId]) : null;
    return (subjectsData?.subjects ?? [])
      .filter((s) => !allowed || allowed.has(s.classId))
      .map((s) => ({
        id: s._id,
        label: allowed ? s.name : `${s.name} — ${classLabelById.get(s.classId) ?? "Class"}`,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [subjectsData, classes, classId, classLabelById]);

  const filters = useMemo<LogbookAnalyticsFilters | null>(() => {
    if (range.error) return null;
    return {
      startDate: range.range.from,
      endDate: range.range.to,
      teacherId: filterValue(teacherId),
      classId: filterValue(classId),
      subjectId: filterValue(subjectId),
    };
  }, [range.error, range.range, teacherId, classId, subjectId]);

  const { data, isLoading, isFetching, error } = useLogbookAnalytics(filters);

  // Plain AD dates: the export PDF's standard fonts cannot draw Devanagari.
  const meta = useMemo(() => {
    const parts = [`${range.range.from} to ${range.range.to}`];
    if (teacherId !== ALL) parts.push(`Teacher: ${teachers.find((t) => t.id === teacherId)?.name ?? ""}`);
    if (classId !== ALL) parts.push(`Class: ${classLabelById.get(classId) ?? ""}`);
    if (subjectId !== ALL) parts.push(`Subject: ${subjects.find((s) => s.id === subjectId)?.label ?? ""}`);
    return parts.join("  |  ");
  }, [range.range, teacherId, classId, subjectId, teachers, classLabelById, subjects]);

  const handleClassChange = useCallback((value: string) => {
    setClassId(value);
    setSubjectId(ALL);
  }, []);

  const notice = reportNotice({
    invalid: range.error,
    error,
    hasData: !!data,
    isLoading,
    failure: "Could not load the logbook report.",
  });

  return (
    <ReportShell
      title="Logbook Report"
      description="Teaching activity, review status, timetable compliance and syllabus coverage"
      onBack={onBack}
      isFetching={isFetching}
      tabs={[...TABS]}
      activeTab={tab}
      onTabChange={setTab}
      notice={notice}
      isLoading={isLoading}
      filters={
        <>
          <RangeFilter range={range} />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <FilterSelect value={teacherId} onChange={setTeacherId} allLabel="All teachers" options={teacherOptions} />
            <FilterSelect value={classId} onChange={handleClassChange} allLabel="All classes" options={classes} />
            <FilterSelect value={subjectId} onChange={setSubjectId} allLabel="All subjects" options={subjects} />
          </div>
        </>
      }
    >
      {data &&
        (tab === "overview" ? (
          <OverviewTab data={data} />
        ) : tab === "teachers" ? (
          <TeachersTab teachers={data.teachers} meta={meta} />
        ) : tab === "compliance" ? (
          <ComplianceTab data={data} meta={meta} />
        ) : (
          <SyllabusTab rows={data.syllabus} meta={meta} />
        ))}
    </ReportShell>
  );
}
