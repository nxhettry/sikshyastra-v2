"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MonthYearSelect } from "@/components/date/MonthYearSelect";
import { PersonAttendanceCard } from "@/components/attendance/PersonAttendanceCard";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { type MonthPeriod, useMonthPeriod } from "@/hooks/useMonthPeriod";
import { useStudentAttendanceRange } from "@/hooks/useStudentAttendanceMarking";
import { studentRecordsApi, StudentRecordListItem } from "@/service/student-records/api";

interface StudentAttendanceViewProps {
  onBack: () => void;
}

export function StudentAttendanceView({ onBack }: StudentAttendanceViewProps) {
  const [selectedStudents, setSelectedStudents] = useState<StudentRecordListItem[]>([]);
  const period = useMonthPeriod();
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebouncedValue(searchQuery, 350);

  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ["student-attendance-search", debouncedQuery],
    queryFn: () =>
      studentRecordsApi.getAll({ sortBy: "classRoll", search: debouncedQuery, status: "active", limit: 20 }),
    enabled: debouncedQuery.trim().length > 0,
    staleTime: 60 * 1000,
  });

  const selectedStudentIds = useMemo(() => selectedStudents.map((s) => s.id), [selectedStudents]);

  const handleClearFilters = () => {
    setSelectedStudents([]);
    period.reset();
    setSearchQuery("");
  };

  const toggleStudent = (student: StudentRecordListItem) => {
    setSelectedStudents((prev) =>
      prev.some((s) => s.id === student.id)
        ? prev.filter((s) => s.id !== student.id)
        : [...prev, student],
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={onBack} className="dark:border-gray-700">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Student Attendance</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Track and monitor individual student attendance
          </p>
        </div>
      </div>

      <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Select Students
              </label>
              <Input
                placeholder="Search by name or roll number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="dark:bg-gray-900 dark:border-gray-700"
              />
              {searchQuery && (
                <div className="mt-2 max-h-48 overflow-y-auto border rounded-md dark:border-gray-700">
                  {isSearching ? (
                    <div className="p-3 text-sm text-gray-500 dark:text-gray-400">Searching...</div>
                  ) : searchResults?.items && searchResults.items.length > 0 ? (
                    searchResults.items.map((student) => (
                      <div
                        key={student.id}
                        onClick={() => toggleStudent(student)}
                        className={`p-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 ${
                          selectedStudentIds.includes(student.id)
                            ? "bg-green-50 dark:bg-green-900"
                            : ""
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedStudentIds.includes(student.id)}
                            onChange={() => {}}
                            className="rounded"
                          />
                          <div className="flex-1">
                            <div className="text-sm font-medium dark:text-gray-200">
                              {student.fullname}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              Roll: {student.profile?.rollNumber || "-"} •{" "}
                              {student.profile?.class?.name || "No class"}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-sm text-gray-500 dark:text-gray-400">
                      No students found
                    </div>
                  )}
                </div>
              )}
            </div>

            <MonthYearSelect
              system={period.system}
              value={period.month}
              onChange={period.setMonth}
              triggerClassName="dark:bg-gray-900 dark:border-gray-700"
            />
          </div>

          {selectedStudents.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedStudents.map((student) => (
                <div
                  key={student.id}
                  className="px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-full text-sm flex items-center gap-2"
                >
                  {student.fullname} ({student.profile?.rollNumber || "-"})
                  <button
                    onClick={() => toggleStudent(student)}
                    className="hover:text-green-600 dark:hover:text-green-400"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {(selectedStudents.length > 0 || !period.isCurrent) && (
            <Button onClick={handleClearFilters} variant="outline" className="w-full md:w-auto gap-2">
              <X className="h-4 w-4" />
              Clear Filters
            </Button>
          )}
        </div>
      </Card>

      {selectedStudents.length > 0 && (
        <div className="space-y-6">
          {selectedStudents.map((student) => (
            <StudentAttendanceCard
              key={student.id}
              student={student}
              period={period}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StudentAttendanceCard({ student, period }: { student: StudentRecordListItem; period: MonthPeriod }) {
  const filters = useMemo(
    () => ({ startDate: period.range.from, endDate: period.range.to, studentId: student.id }),
    [period.range, student.id],
  );
  const { data: rows, isLoading } = useStudentAttendanceRange(filters);
  const classId = student.profile?.classId;
  const sectionId = student.profile?.sectionId;
  const holidayScope = useMemo(
    () => [classId, sectionId].filter((id): id is string => !!id),
    [classId, sectionId],
  );

  const subtitle = [
    `Roll No: ${student.profile?.rollNumber || "-"}`,
    student.profile?.class?.name || "No class",
    student.email,
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <PersonAttendanceCard
      title={student.fullname}
      subtitle={subtitle}
      rows={rows}
      isLoading={isLoading}
      period={period}
      reviewScreen="Mark Student Attendance"
      holidayScope={holidayScope}
    />
  );
}
