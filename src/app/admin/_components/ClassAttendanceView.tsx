"use client";

import { useCallback, useMemo, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GroupAttendanceReport, type GroupReportExport } from "@/components/attendance/GroupAttendanceReport";
import { useClasses } from "@/hooks/useClass";
import { useMonthPeriod } from "@/hooks/useMonthPeriod";
import { useStudentAttendanceRange } from "@/hooks/useStudentAttendanceMarking";
import type { AttendanceRowLike } from "@/lib/attendance/stats";
import type { StudentAttendanceRow } from "@/service/student-attendance/api";

interface ClassAttendanceViewProps {
  onBack: () => void;
}

const rollNumberOf = (row: AttendanceRowLike) => (row as StudentAttendanceRow).rollNumber || "-";

export function ClassAttendanceView({ onBack }: ClassAttendanceViewProps) {
  const { data: classesData, isLoading: isLoadingClasses } = useClasses({ isActive: true });
  const [selectedClassId, setSelectedClassId] = useState("");
  const period = useMonthPeriod();

  const selectedClass = useMemo(
    () => classesData?.classes?.find((cls) => cls._id === selectedClassId),
    [classesData, selectedClassId],
  );

  const filters = useMemo(
    () =>
      selectedClassId
        ? { startDate: period.range.from, endDate: period.range.to, classId: selectedClassId }
        : undefined,
    [selectedClassId, period.range],
  );
  const { data: rows, isLoading } = useStudentAttendanceRange(filters);
  const holidayScope = useMemo(() => (selectedClassId ? [selectedClassId] : []), [selectedClassId]);

  const group = useMemo(
    () =>
      selectedClass
        ? {
            heading: `${selectedClass.name} - ${selectedClass.grade}`,
            details: `Class Teacher: ${selectedClass.classTeacher?.fullname || "Not assigned"} • Academic Year: ${selectedClass.academicYear}`,
          }
        : null,
    [selectedClass],
  );

  const exportConfig = useMemo<GroupReportExport | null>(
    () =>
      selectedClass
        ? {
            reportTitle: "Student Attendance Report",
            scopeLabel: `Class: ${selectedClass.name} - ${selectedClass.grade}`,
            detailColumnLabel: "Roll No.",
            fileNamePrefix: `student-attendance-${selectedClass.name}`,
            detailOf: rollNumberOf,
          }
        : null,
    [selectedClass],
  );

  const { reset } = period;
  const handleClear = useCallback(() => {
    setSelectedClassId("");
    reset();
  }, [reset]);

  const selector = (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Select Class</label>
      <Select value={selectedClassId} onValueChange={setSelectedClassId}>
        <SelectTrigger className="dark:bg-gray-900 dark:border-gray-700">
          <SelectValue placeholder="Select a class" />
        </SelectTrigger>
        <SelectContent>
          {isLoadingClasses ? (
            <SelectItem value="loading" disabled>
              Loading...
            </SelectItem>
          ) : (
            classesData?.classes?.map((cls) => (
              <SelectItem key={cls._id} value={cls._id}>
                {cls.name} - {cls.grade}
              </SelectItem>
            ))
          )}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <GroupAttendanceReport
      title="Class Attendance"
      description="Day-by-day attendance summary for a class"
      onBack={onBack}
      selector={selector}
      hasSelection={!!selectedClassId}
      onClear={handleClear}
      period={period}
      group={group}
      memberNoun="Students"
      rows={rows}
      isLoading={isLoading}
      exportConfig={exportConfig}
      emptyPrompt="Select a class to view attendance records"
      holidayScope={holidayScope}
    />
  );
}
