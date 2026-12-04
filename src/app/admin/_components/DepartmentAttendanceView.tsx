"use client";

import { useCallback, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GroupAttendanceReport, type GroupReportExport } from "@/components/attendance/GroupAttendanceReport";
import { useDepartments } from "@/hooks/useDepartments";
import { useFeatures } from "@/hooks/useFeatures";
import { useMonthPeriod } from "@/hooks/useMonthPeriod";
import { useStaffAttendanceRange } from "@/hooks/useStaffAttendance";

interface DepartmentAttendanceViewProps {
  onBack: () => void;
}

export function DepartmentAttendanceView({ onBack }: DepartmentAttendanceViewProps) {
  const { has: hasFeature } = useFeatures();
  const departmentsEnabled = hasFeature("staff_departments");

  const { data: departments, isLoading: isLoadingDepartments } = useDepartments(
    { status: "active" },
    { enabled: departmentsEnabled },
  );
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
  const period = useMonthPeriod();

  const selectedDepartment = useMemo(
    () => departments?.find((department) => department.id === selectedDepartmentId),
    [departments, selectedDepartmentId],
  );

  const filters = useMemo(
    () =>
      selectedDepartmentId
        ? { startDate: period.range.from, endDate: period.range.to, departmentId: selectedDepartmentId }
        : undefined,
    [selectedDepartmentId, period.range],
  );
  const { data: rows, isLoading } = useStaffAttendanceRange(filters);

  const group = useMemo(
    () =>
      selectedDepartment
        ? {
            heading: selectedDepartment.name,
            details: `Head: ${selectedDepartment.head?.fullname || "Not assigned"} • Staff Count: ${selectedDepartment._count.staff}`,
          }
        : null,
    [selectedDepartment],
  );

  const exportConfig = useMemo<GroupReportExport | null>(() => {
    if (!selectedDepartment) return null;
    const departmentName = selectedDepartment.name;
    return {
      reportTitle: "Staff Attendance Report",
      scopeLabel: `Department: ${departmentName}`,
      detailColumnLabel: "Department",
      fileNamePrefix: `staff-attendance-${departmentName}`,
      detailOf: () => departmentName,
    };
  }, [selectedDepartment]);

  const { reset } = period;
  const handleClear = useCallback(() => {
    setSelectedDepartmentId("");
    reset();
  }, [reset]);

  if (!departmentsEnabled) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={onBack} className="dark:border-gray-700">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Department Attendance</h2>
        </div>
        <Card className="p-12 text-center dark:bg-gray-800 dark:border-gray-700">
          <p className="text-gray-600 dark:text-gray-400">
            Enable the staff departments feature to view and export attendance by department.
          </p>
        </Card>
      </div>
    );
  }

  const selector = (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Select Department</label>
      <Select value={selectedDepartmentId} onValueChange={setSelectedDepartmentId}>
        <SelectTrigger className="dark:bg-gray-900 dark:border-gray-700">
          <SelectValue placeholder="Select a department" />
        </SelectTrigger>
        <SelectContent>
          {isLoadingDepartments ? (
            <SelectItem value="loading" disabled>
              Loading...
            </SelectItem>
          ) : (
            departments?.map((department) => (
              <SelectItem key={department.id} value={department.id}>
                {department.name}
              </SelectItem>
            ))
          )}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <GroupAttendanceReport
      title="Department Attendance"
      description="Day-by-day attendance summary for a department"
      onBack={onBack}
      selector={selector}
      hasSelection={!!selectedDepartmentId}
      onClear={handleClear}
      period={period}
      group={group}
      memberNoun="Staff"
      rows={rows}
      isLoading={isLoading}
      exportConfig={exportConfig}
      emptyPrompt="Select a department to view attendance records"
    />
  );
}
