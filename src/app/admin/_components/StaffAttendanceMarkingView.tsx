"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, CalendarCheck, CheckCheck, Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DualDateInput } from "@/components/DualDateInput";
import { formatNepalTime as formatTime, todayKey } from "@/lib/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDepartments } from "@/hooks/useDepartments";
import { useFeatures } from "@/hooks/useFeatures";
import {
  useBulkMarkStaffAttendance,
  useMarkStaffAttendance,
  useResolveStaffAttendance,
  useStaffAttendance,
} from "@/hooks/useStaffAttendance";
import { StaffAttendanceRow, StaffAttendanceStatus } from "@/service/staff-attendance/api";
import {
  ATTENDANCE_STATUS_BADGE_CLASS,
  ATTENDANCE_STATUS_LABELS,
  AttendanceStatusOption,
} from "@/components/attendance/attendance-status";
import { AttendanceMarkDialog } from "@/components/attendance/AttendanceMarkDialog";
import { BulkAttendanceBar } from "@/components/attendance/BulkAttendanceBar";

const ALL_DEPARTMENTS = "__all__";

function StatusCell({
  row,
  onEdit,
  onResolve,
  isResolving,
}: {
  row: StaffAttendanceRow;
  onEdit: () => void;
  onResolve: (status: StaffAttendanceStatus) => void;
  isResolving: boolean;
}) {
  if (row.status === "needs_review" && row.manualStatus) {
    return (
      <div className="space-y-2">
        <Badge className={ATTENDANCE_STATUS_BADGE_CLASS.needs_review}>Needs review</Badge>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Marked <span className="font-medium">{ATTENDANCE_STATUS_LABELS[row.manualStatus]}</span>, but
          biometric logs {row.biometricCheckIn ? "show activity" : "show none"} that day.
        </p>
        <div className="flex flex-wrap gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            disabled={isResolving}
            onClick={() => onResolve(row.manualStatus!)}
          >
            Keep: {ATTENDANCE_STATUS_LABELS[row.manualStatus]}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            disabled={isResolving}
            onClick={() => onResolve("present")}
          >
            Use biometric: Present
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {row.status ? (
        <Badge className={ATTENDANCE_STATUS_BADGE_CLASS[row.status] || ""}>
          {ATTENDANCE_STATUS_LABELS[row.status as StaffAttendanceStatus]}
          {row.source === "biometric" && " (biometric)"}
        </Badge>
      ) : (
        <Badge variant="secondary">Not marked</Badge>
      )}
      <Button type="button" size="sm" variant="outline" className="h-7 w-36 text-xs" onClick={onEdit}>
        Mark / change
      </Button>
    </div>
  );
}

interface StaffAttendanceMarkingViewProps {
  onBack?: () => void;
}

export function StaffAttendanceMarkingView({ onBack }: StaffAttendanceMarkingViewProps) {
  const { has: hasFeature } = useFeatures();
  const departmentsEnabled = hasFeature("staff_departments");

  const [date, setDate] = useState(todayKey);
  const [departmentFilter, setDepartmentFilter] = useState(ALL_DEPARTMENTS);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<AttendanceStatusOption | "">("");
  const [editingRow, setEditingRow] = useState<StaffAttendanceRow | null>(null);

  const { data: departments } = useDepartments(
    { status: "active" },
    { enabled: departmentsEnabled },
  );

  const effectiveDepartmentId =
    departmentFilter === ALL_DEPARTMENTS ? undefined : departmentFilter;

  const { data: rows, isLoading } = useStaffAttendance({
    date,
    departmentId: departmentsEnabled ? effectiveDepartmentId : undefined,
  });

  const markMutation = useMarkStaffAttendance();
  const bulkMarkMutation = useBulkMarkStaffAttendance();
  const resolveMutation = useResolveStaffAttendance();

  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const unmarkedUserIds = useMemo(
    () => (rows || []).filter((row) => row.status === null).map((row) => row.userId),
    [rows],
  );

  const needsReviewCount = useMemo(
    () => (rows || []).filter((row) => row.status === "needs_review").length,
    [rows],
  );

  const allSelected = !!rows && rows.length > 0 && selectedIds.size === rows.length;

  const toggleSelectAll = () => {
    if (!rows) return;
    setSelectedIds(allSelected ? new Set() : new Set(rows.map((row) => row.userId)));
  };

  const toggleSelectRow = (userId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setBulkStatus("");
  };

  const handleResolve = async (id: string, status: StaffAttendanceStatus) => {
    setResolvingId(id);
    try {
      await resolveMutation.mutateAsync({ id, data: { status } });
    } finally {
      setResolvingId(null);
    }
  };

  const handleBulkMarkPresent = () => {
    if (unmarkedUserIds.length === 0) return;
    bulkMarkMutation.mutate({ date, status: "present", userIds: unmarkedUserIds });
  };

  const handleBulkApply = async () => {
    if (!bulkStatus || selectedIds.size === 0) return;
    await bulkMarkMutation.mutateAsync({
      date,
      status: bulkStatus as StaffAttendanceStatus,
      userIds: Array.from(selectedIds),
    });
    clearSelection();
  };

  const handleDialogSubmit = async (status: AttendanceStatusOption, note: string) => {
    if (!editingRow) return;
    await markMutation.mutateAsync({
      userId: editingRow.userId,
      date,
      status: status as StaffAttendanceStatus,
      note: note || undefined,
    });
    setEditingRow(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {onBack && (
            <Button
              variant="outline"
              size="icon"
              onClick={onBack}
              className="dark:border-gray-700"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Mark Staff Attendance</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Manual entries are reconciled against biometric logs for the same day.
            </p>
          </div>
        </div>
        <Button
          className="w-full gap-2 sm:w-auto"
          disabled={unmarkedUserIds.length === 0 || bulkMarkMutation.isPending}
          onClick={handleBulkMarkPresent}
        >
          {bulkMarkMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCheck className="h-4 w-4" />
          )}
          Mark all unmarked present
        </Button>
      </div>

      <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-gray-400" />
            <DualDateInput
              value={date}
              onChange={setDate}
              inputClassName="w-44"
              allowClear={false}
            />
          </div>
          {departmentsEnabled && (
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-full sm:w-56">
                <SelectValue placeholder="All departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_DEPARTMENTS}>All departments</SelectItem>
                {departments?.map((department) => (
                  <SelectItem key={department.id} value={department.id}>
                    {department.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {needsReviewCount > 0 && (
            <Badge className={ATTENDANCE_STATUS_BADGE_CLASS.needs_review}>
              {needsReviewCount} need{needsReviewCount === 1 ? "s" : ""} review
            </Badge>
          )}
        </div>
      </Card>

      <BulkAttendanceBar
        selectedCount={selectedIds.size}
        status={bulkStatus}
        onStatusChange={setBulkStatus}
        onApply={handleBulkApply}
        onClear={clearSelection}
        isApplying={bulkMarkMutation.isPending}
      />

      <Card className="overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        ) : !rows || rows.length === 0 ? (
          <div className="py-12 text-center text-gray-600 dark:text-gray-400">
            No active staff found for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <Checkbox checked={allSelected} onCheckedChange={toggleSelectAll} />
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                    Staff
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                    Biometric Check-in / out
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-gray-700">
                {rows.map((row) => (
                  <tr key={row.userId} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-4 py-4">
                      <Checkbox
                        checked={selectedIds.has(row.userId)}
                        onCheckedChange={() => toggleSelectRow(row.userId)}
                      />
                    </td>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900 dark:text-white">
                      {row.fullname}
                    </td>
                    <td className="px-4 py-4">
                      <StatusCell
                        row={row}
                        isResolving={resolvingId === row.id && resolveMutation.isPending}
                        onEdit={() => setEditingRow(row)}
                        onResolve={(status) => row.id && handleResolve(row.id, status)}
                      />
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {formatTime(row.biometricCheckIn)} - {formatTime(row.biometricCheckOut)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <AttendanceMarkDialog
        open={!!editingRow}
        onOpenChange={(open) => !open && setEditingRow(null)}
        personName={editingRow?.fullname || ""}
        defaultStatus={
          editingRow?.status && editingRow.status !== "needs_review" ? editingRow.status : editingRow?.manualStatus
        }
        defaultNote={editingRow?.note}
        isSubmitting={markMutation.isPending}
        onSubmit={handleDialogSubmit}
      />
    </div>
  );
}
