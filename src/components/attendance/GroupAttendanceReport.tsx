"use client";

import { memo, useCallback, useMemo, type ReactNode } from "react";
import { ArrowLeft, Download, FileSpreadsheet, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MonthYearSelect } from "@/components/date/MonthYearSelect";
import { useAuth } from "@/hooks/useAuth";
import type { MonthPeriod } from "@/hooks/useMonthPeriod";
import { type DayKey, formatDayLabel, todayKey, weekdayShort } from "@/lib/calendar";
import type { AttendanceRowLike } from "@/lib/attendance/stats";
import { buildAttendanceMatrix, buildDaySummaries, buildGroupStats, type DaySummary } from "@/lib/attendance/group";
import { type ExportMatrixMeta, exportAttendanceMatrixToExcel, exportAttendanceMatrixToPdf } from "@/lib/attendance/export";
import type { HolidayScope } from "@/lib/calendar-events";
import { useHolidayKeys } from "@/hooks/useCalendarEvents";

export interface GroupReportExport {
  reportTitle: string;
  scopeLabel: string;
  detailColumnLabel: string;
  fileNamePrefix: string;
  detailOf: (row: AttendanceRowLike) => string;
}

interface GroupAttendanceReportProps {
  title: string;
  description: string;
  onBack: () => void;
  /** The class/department picker, laid out as the first filter column. */
  selector: ReactNode;
  hasSelection: boolean;
  onClear: () => void;
  period: MonthPeriod;
  /** Shown above the day table once a group is selected. */
  group: { heading: string; details: string } | null;
  memberNoun: string;
  rows: AttendanceRowLike[] | undefined;
  isLoading: boolean;
  exportConfig: GroupReportExport | null;
  emptyPrompt: string;
  /** Whose calendar holidays apply; departments use whole-school holidays only. Must be memoized. */
  holidayScope?: HolidayScope;
}

const OFF_DAY_LABEL = { weekend: "Saturday", holiday: "Holiday", upcoming: "Upcoming" } as const;

const COUNT_COLUMNS = [
  { key: "present", label: "Present", className: "text-green-700 dark:text-green-400" },
  { key: "absent", label: "Absent", className: "text-red-700 dark:text-red-400" },
  { key: "late", label: "Late", className: "text-yellow-700 dark:text-yellow-400" },
  { key: "halfday", label: "Half Day", className: "text-blue-700 dark:text-blue-400" },
  { key: "leave", label: "Leave", className: "text-purple-700 dark:text-purple-400" },
] as const;

const HEAD_CELL = "px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300";

const StatCard = memo(function StatCard({ label, value, tone }: { label: string; value: ReactNode; tone: string }) {
  return (
    <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${tone}`}>
          <Users className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-400">{label}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
      </div>
    </Card>
  );
});

const DayRow = memo(function DayRow({ day, label }: { day: DaySummary; label: { primary: string; secondary: string } }) {
  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700">
      <td className="px-4 py-3 text-sm">
        <p className="font-medium text-gray-900 dark:text-white">
          {weekdayShort(day.date)}, {label.primary}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{label.secondary}</p>
      </td>
      {day.kind !== "school" ? (
        <td className="px-4 py-3 text-sm text-gray-400" colSpan={COUNT_COLUMNS.length + 1}>
          {OFF_DAY_LABEL[day.kind]}
        </td>
      ) : (
        <>
          {COUNT_COLUMNS.map((column) => (
            <td key={column.key} className={`px-4 py-3 text-sm ${column.className}`}>
              {day[column.key]}
            </td>
          ))}
          <td className="px-4 py-3 text-sm">
            {day.needsReview > 0 && (
              <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                {day.needsReview} need review
              </Badge>
            )}
            {day.notMarked > 0 && (
              <Badge variant="secondary" className="ml-1">
                {day.notMarked} not marked
              </Badge>
            )}
          </td>
        </>
      )}
    </tr>
  );
});

/** Day-by-day attendance for a class or department over one month, with Excel/PDF export. */
export function GroupAttendanceReport({
  title,
  description,
  onBack,
  selector,
  hasSelection,
  onClear,
  period,
  group,
  memberNoun,
  rows,
  isLoading,
  exportConfig,
  emptyPrompt,
  holidayScope = "school",
}: GroupAttendanceReportProps) {
  const { user } = useAuth();
  const today = todayKey();
  const { system, range } = period;
  const holidays = useHolidayKeys(range, holidayScope);

  const summaries = useMemo(
    () => (rows ? buildDaySummaries(rows, range, today, holidays) : []),
    [rows, range, today, holidays],
  );
  const stats = useMemo(
    () => (rows && rows.length > 0 ? buildGroupStats(rows, summaries, today) : null),
    [rows, summaries, today],
  );
  const dayLabels = useMemo(
    () => new Map<DayKey, ReturnType<typeof formatDayLabel>>(summaries.map((day) => [day.date, formatDayLabel(system, day.date)])),
    [summaries, system],
  );

  const canExport = !!exportConfig && !!rows && rows.length > 0;

  const buildExport = useCallback(() => {
    if (!exportConfig || !rows) return null;
    const matrix = buildAttendanceMatrix(rows, range, system, today, exportConfig.detailOf, holidays);
    const meta: ExportMatrixMeta = {
      system,
      schoolName: user?.schoolName || "School",
      reportTitle: exportConfig.reportTitle,
      scopeLabel: exportConfig.scopeLabel,
      periodLabel: `${period.label} (${period.spanLabel})`,
      detailColumnLabel: exportConfig.detailColumnLabel,
      fileNamePrefix: `${exportConfig.fileNamePrefix}-${period.label}`,
    };
    return { matrix, meta };
  }, [exportConfig, rows, range, system, today, holidays, user?.schoolName, period.label, period.spanLabel]);

  const handleExportExcel = useCallback(() => {
    const payload = buildExport();
    if (payload) exportAttendanceMatrixToExcel(payload.matrix, payload.meta);
  }, [buildExport]);

  const handleExportPdf = useCallback(async () => {
    const payload = buildExport();
    if (!payload) return;
    try {
      await exportAttendanceMatrixToPdf(payload.matrix, payload.meta);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to export PDF");
    }
  }, [buildExport]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={onBack} className="dark:border-gray-700">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{description}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" disabled={!canExport} onClick={handleExportExcel}>
            <FileSpreadsheet className="h-4 w-4" />
            <span className="hidden sm:inline">Export Excel</span>
          </Button>
          <Button variant="outline" className="gap-2" disabled={!canExport} onClick={handleExportPdf}>
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export PDF</span>
          </Button>
        </div>
      </div>

      <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {selector}
          <MonthYearSelect
            system={system}
            value={period.month}
            onChange={period.setMonth}
            triggerClassName="dark:bg-gray-900 dark:border-gray-700"
          />
        </div>
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          {period.label} · {period.spanLabel}
        </p>

        {(hasSelection || !period.isCurrent) && (
          <Button onClick={onClear} variant="outline" className="w-full md:w-auto gap-2 mt-4">
            <X className="h-4 w-4" />
            Clear Filters
          </Button>
        )}
      </Card>

      {group && stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard
            label={`Total ${memberNoun}`}
            value={stats.members}
            tone="bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-400"
          />
          <StatCard
            label="School Days"
            value={stats.schoolDays}
            tone="bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-400"
          />
          <StatCard
            label="Avg. Attendance"
            value={`${stats.averageAttendance}%`}
            tone="bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-400"
          />
          <StatCard
            label="Present Today"
            value={stats.presentToday}
            tone="bg-orange-100 text-orange-600 dark:bg-orange-900 dark:text-orange-400"
          />
        </div>
      )}

      {group ? (
        <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{group.heading}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">{group.details}</p>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-gray-500 dark:text-gray-400">
              Loading attendance data...
            </div>
          ) : !rows || rows.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-gray-500 dark:text-gray-400">
              No attendance records found for this period
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className={HEAD_CELL}>Date</th>
                    {COUNT_COLUMNS.map((column) => (
                      <th key={column.key} className={HEAD_CELL}>
                        {column.label}
                      </th>
                    ))}
                    <th className={HEAD_CELL}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {summaries.map((day) => (
                    <DayRow key={day.date} day={day} label={dayLabels.get(day.date)!} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : (
        <Card className="p-12 text-center dark:bg-gray-800 dark:border-gray-700">
          <p className="text-gray-600 dark:text-gray-400">{emptyPrompt}</p>
        </Card>
      )}
    </div>
  );
}
