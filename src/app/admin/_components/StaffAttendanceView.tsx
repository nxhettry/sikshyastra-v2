"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MonthYearSelect } from "@/components/date/MonthYearSelect";
import { PersonAttendanceCard } from "@/components/attendance/PersonAttendanceCard";
import { useUsers } from "../user/hooks/useUser";
import { useDepartments } from "@/hooks/useDepartments";
import { useFeatures } from "@/hooks/useFeatures";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { type MonthPeriod, useMonthPeriod } from "@/hooks/useMonthPeriod";
import { useStaffAttendanceRange } from "@/hooks/useStaffAttendance";

interface StaffSearchResult {
  id: string;
  fullname: string;
  email: string;
  departmentId?: string | null;
}

interface StaffAttendanceViewProps {
  onBack: () => void;
}

export function StaffAttendanceView({ onBack }: StaffAttendanceViewProps) {
  const { has: hasFeature } = useFeatures();
  const departmentsEnabled = hasFeature("staff_departments");

  const [selectedStaff, setSelectedStaff] = useState<StaffSearchResult[]>([]);
  const period = useMonthPeriod();
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebouncedValue(searchQuery, 350);

  const { data: departments } = useDepartments({ status: "active" }, { enabled: departmentsEnabled });
  const departmentNameById = useMemo(
    () => new Map((departments || []).map((department) => [department.id, department.name])),
    [departments],
  );

  const { data: searchResults, isLoading: isSearching } = useUsers(
    { type: "staff", search: debouncedQuery, status: "active", limit: 20 },
    { enabled: debouncedQuery.trim().length > 0 },
  );

  const selectedStaffIds = useMemo(() => selectedStaff.map((s) => s.id), [selectedStaff]);

  const handleClearFilters = () => {
    setSelectedStaff([]);
    period.reset();
    setSearchQuery("");
  };

  const toggleStaff = (staff: StaffSearchResult) => {
    setSelectedStaff((prev) =>
      prev.some((s) => s.id === staff.id) ? prev.filter((s) => s.id !== staff.id) : [...prev, staff],
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={onBack} className="dark:border-gray-700">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Staff Attendance</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Track and monitor individual staff attendance history
          </p>
        </div>
      </div>

      <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Select Staff
              </label>
              <Input
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="dark:bg-gray-900 dark:border-gray-700"
              />
              {searchQuery && (
                <div className="mt-2 max-h-48 overflow-y-auto border rounded-md dark:border-gray-700">
                  {isSearching ? (
                    <div className="p-3 text-sm text-gray-500 dark:text-gray-400">Searching...</div>
                  ) : searchResults?.users && searchResults.users.length > 0 ? (
                    searchResults.users.map((staff) => (
                      <div
                        key={staff.id || staff._id}
                        onClick={() =>
                          toggleStaff({
                            id: staff.id || staff._id!,
                            fullname: staff.fullname,
                            email: staff.email,
                            departmentId: staff.departmentId,
                          })
                        }
                        className={`p-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 ${
                          selectedStaffIds.includes(staff.id || staff._id!)
                            ? "bg-green-50 dark:bg-green-900"
                            : ""
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedStaffIds.includes(staff.id || staff._id!)}
                            onChange={() => {}}
                            className="rounded"
                          />
                          <div className="flex-1">
                            <div className="text-sm font-medium dark:text-gray-200">{staff.fullname}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {staff.email}
                              {departmentsEnabled && staff.departmentId
                                ? ` • ${departmentNameById.get(staff.departmentId) || "No department"}`
                                : ""}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-sm text-gray-500 dark:text-gray-400">No staff found</div>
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

          {selectedStaff.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedStaff.map((staff) => (
                <div
                  key={staff.id}
                  className="px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-full text-sm flex items-center gap-2"
                >
                  {staff.fullname}
                  <button
                    onClick={() => toggleStaff(staff)}
                    className="hover:text-green-600 dark:hover:text-green-400"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {(selectedStaff.length > 0 || !period.isCurrent) && (
            <Button onClick={handleClearFilters} variant="outline" className="w-full md:w-auto gap-2">
              <X className="h-4 w-4" />
              Clear Filters
            </Button>
          )}
        </div>
      </Card>

      {selectedStaff.length > 0 && (
        <div className="space-y-6">
          {selectedStaff.map((staff) => (
            <StaffAttendanceCard
              key={staff.id}
              staff={staff}
              departmentName={staff.departmentId ? departmentNameById.get(staff.departmentId) : undefined}
              period={period}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StaffAttendanceCard({
  staff,
  departmentName,
  period,
}: {
  staff: StaffSearchResult;
  departmentName?: string;
  period: MonthPeriod;
}) {
  const filters = useMemo(
    () => ({ startDate: period.range.from, endDate: period.range.to, userId: staff.id }),
    [period.range, staff.id],
  );
  const { data: rows, isLoading } = useStaffAttendanceRange(filters);

  return (
    <PersonAttendanceCard
      title={staff.fullname}
      subtitle={departmentName ? `${staff.email} • ${departmentName}` : staff.email}
      rows={rows}
      isLoading={isLoading}
      period={period}
      reviewScreen="Mark Staff Attendance"
    />
  );
}
