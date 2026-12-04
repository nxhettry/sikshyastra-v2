"use client";

import { useMemo, useState } from "react";
import { useAttendanceReport } from "@/hooks/useReports";
import { useDepartments } from "@/hooks/useDepartments";
import { useClassOptions } from "@/hooks/useSelectOptions";
import type { AttendanceReportFilters } from "@/service/reports/api";
import { ChartCard } from "../shared/charts";
import { ALL, FilterSelect, RangeFilter, ReportShell, filterValue, reportNotice } from "../shared/ReportShell";
import { useReportRange } from "../shared/useReportRange";
import { formatDayLong } from "../shared/report-format";
import { AttendanceOverview } from "./AttendanceOverview";
import { ClassAttendanceTable, LowAttendanceTable, StaffAttendanceTable } from "./AttendanceTables";

const MAX_DAYS = 186;

const TABS = [
  { id: "students", label: "Students" },
  { id: "staff", label: "Staff" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const STUDENT_NOUN = { one: "Student", many: "Students" };
const STAFF_NOUN = { one: "Staff", many: "Staff" };

export function AttendanceReport({ onBack }: { onBack: () => void }) {
  const range = useReportRange(30, MAX_DAYS);
  const [classId, setClassId] = useState(ALL);
  const [departmentId, setDepartmentId] = useState(ALL);
  const [tab, setTab] = useState<TabId>("students");

  const { options: classes, labelById } = useClassOptions();
  const { data: departmentsData } = useDepartments();
  const departments = useMemo(
    () => (departmentsData ?? []).map((d) => ({ id: d.id, label: d.name })).sort((a, b) => a.label.localeCompare(b.label)),
    [departmentsData],
  );

  const filters = useMemo<AttendanceReportFilters | null>(
    () =>
      range.error
        ? null
        : {
            startDate: range.range.from,
            endDate: range.range.to,
            classId: filterValue(classId),
            departmentId: filterValue(departmentId),
          },
    [range.error, range.range, classId, departmentId],
  );

  const { data, isLoading, isFetching, error } = useAttendanceReport(filters);

  const meta = useMemo(() => {
    const parts = [`${range.range.from} to ${range.range.to}`];
    if (tab === "students" && classId !== ALL) parts.push(`Class: ${labelById.get(classId) ?? ""}`);
    if (tab === "staff" && departmentId !== ALL) {
      parts.push(`Department: ${departments.find((d) => d.id === departmentId)?.label ?? ""}`);
    }
    return parts.join("  |  ");
  }, [range.range, tab, classId, departmentId, labelById, departments]);

  return (
    <ReportShell
      title="Attendance Report"
      description="Student and staff attendance, with holidays and Saturdays left out"
      onBack={onBack}
      isFetching={isFetching}
      tabs={[...TABS]}
      activeTab={tab}
      onTabChange={setTab}
      isLoading={isLoading}
      notice={reportNotice({
        invalid: range.error,
        error,
        hasData: !!data,
        isLoading,
        failure: "Could not load the attendance report.",
      })}
      filters={
        <>
          <RangeFilter range={range} />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {tab === "students" ? (
              <FilterSelect value={classId} onChange={setClassId} allLabel="All classes" options={classes} />
            ) : (
              departments.length > 0 && (
                <FilterSelect
                  value={departmentId}
                  onChange={setDepartmentId}
                  allLabel="All departments"
                  options={departments}
                />
              )
            )}
          </div>
        </>
      }
    >
      {data && (
        <div className="space-y-4">
          {data.through < data.range.endDate && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Counted up to today ({formatDayLong(data.through)}); later days have not happened yet.
            </p>
          )}
          {tab === "students" ? (
            <>
              <AttendanceOverview
                noun={STUDENT_NOUN}
                summary={data.students.summary}
                status={data.students.status}
                trend={data.students.trend}
                calendar={data.calendar}
                threshold={data.threshold}
              />
              <ChartCard title="By class">
                <ClassAttendanceTable rows={data.students.classes} threshold={data.threshold} meta={meta} />
              </ChartCard>
              <ChartCard title="Students who need follow-up">
                <LowAttendanceTable rows={data.students.low} threshold={data.threshold} meta={meta} />
              </ChartCard>
            </>
          ) : (
            <>
              <AttendanceOverview
                noun={STAFF_NOUN}
                summary={data.staff.summary}
                status={data.staff.status}
                trend={data.staff.trend}
                calendar={data.calendar}
                threshold={data.threshold}
              />
              <ChartCard title="Staff attendance">
                <StaffAttendanceTable rows={data.staff.people} threshold={data.threshold} meta={meta} />
              </ChartCard>
            </>
          )}
        </div>
      )}
    </ReportShell>
  );
}
