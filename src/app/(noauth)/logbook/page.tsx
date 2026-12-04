"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, CalendarOff, ChevronRight, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useMyLogbooks } from "@/hooks/useLogbook";
import { useClasses } from "@/hooks/useClass";
import { useScheduleForDate, type ExtendedPeriod } from "@/hooks/useTodaySchedule";
import { useCalendarEvents } from "@/hooks/useCalendarEvents";
import { LogbookDrawer, type LogbookToEdit, type PeriodData } from "@/components/LogbookDrawer";
import { DualDateInput } from "@/components/DualDateInput";
import { LOGBOOK_MAX_BACKDATE_DAYS } from "@/service/logbook/api";
import { addDays, todayKey } from "@/lib/calendar/day-key";
import { BottomNav } from "../_components/BottomNav";
import { bsSuffix } from "@/lib/bs-format";
import {
  TeacherLogDetailSheet,
  type TeacherLog,
} from "./_components/TeacherLogDetailSheet";

type StatusFilter = "" | "Submitted" | "Coordinator Approved" | "Rejected";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "", label: "All" },
  { value: "Submitted", label: "Pending" },
  { value: "Coordinator Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
];

const RANGE_OPTIONS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
];

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  Submitted: {
    label: "Pending",
    className: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  },
  "Coordinator Approved": {
    label: "Approved",
    className:
      "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  },
  Rejected: {
    label: "Rejected",
    className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  },
};

const toIsoDay = (date: Date) => date.toISOString().split("T")[0];

const formatShort = (value: string) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

const formatTime = (time: string) => {
  if (!time) return "";
  const [hour, minute] = time.split(":").map(Number);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minute.toString().padStart(2, "0")} ${period}`;
};

const resolveId = (v: { _id: string } | string | null | undefined) =>
  v && typeof v === "object" ? v._id : v;

const periodClassIds = (period: ExtendedPeriod) =>
  [resolveId(period.classId), resolveId(period.sectionId)].filter((id): id is string => !!id);

export default function TeacherLogbookPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [status, setStatus] = useState<StatusFilter>("");
  const [rangeDays, setRangeDays] = useState(30);

  const today = todayKey();
  const earliestLogDate = addDays(today, -LOGBOOK_MAX_BACKDATE_DAYS);
  const [logDate, setLogDate] = useState(today);
  const [logOnHoliday, setLogOnHoliday] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [periodData, setPeriodData] = useState<PeriodData | undefined>();
  const [logToEdit, setLogToEdit] = useState<LogbookToEdit | undefined>();

  const [detailLog, setDetailLog] = useState<TeacherLog | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const filters = useMemo(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - rangeDays);
    return {
      startDate: toIsoDay(start),
      endDate: toIsoDay(end),
      ...(status ? { status } : {}),
    };
  }, [rangeDays, status]);

  const { data, isLoading, refetch } = useMyLogbooks(filters);
  const { schedule: daySchedule, scheduleLoading, refetchLogbooks } = useScheduleForDate(logDate);
  const { data: classesData } = useClasses();

  const logDayRange = useMemo(() => ({ from: logDate, to: logDate }), [logDate]);
  const { data: dayEvents } = useCalendarEvents(logDayRange);
  const dayHolidays = useMemo(
    () => (dayEvents?.events ?? []).filter((event) => event.type === "holiday"),
    [dayEvents]
  );
  const schoolHoliday = useMemo(() => dayHolidays.find((event) => event.classIds.length === 0), [dayHolidays]);
  const isClassHoliday = useCallback(
    (period: ExtendedPeriod) =>
      dayHolidays.some((event) => periodClassIds(period).some((id) => event.classIds.includes(id))),
    [dayHolidays]
  );

  const handleLogDateChange = useCallback(
    (value: string) => {
      // Clearing the field or typing an out-of-window day falls back to today.
      setLogDate(value && value >= earliestLogDate && value <= today ? value : today);
      setLogOnHoliday(false);
    },
    [earliestLogDate, today]
  );

  const classNameById = useMemo(() => {
    const map = new Map<string, string>();
    (classesData?.classes ?? []).forEach((c) => {
      map.set(c._id, c.grade ? `${c.name} ${c.grade}` : c.name);
    });
    return map;
  }, [classesData]);

  const classLabelFor = (log: { classId?: { _id: string } | string | null }) =>
    classNameById.get(resolveId(log.classId) || "") || "Class";

  const logs = (data?.logbooks ?? []) as TeacherLog[];

  // Un-logged, non-break periods on the chosen day — the "log a class" shortcut.
  const loggablePeriods = useMemo(
    () => (daySchedule ?? []).filter((p) => !p.isBreak && !p.hasLogEntry),
    [daySchedule]
  );

  const openCreate = (period: ExtendedPeriod) => {
    setLogToEdit(undefined);
    setPeriodData(period as unknown as PeriodData);
    setDrawerOpen(true);
  };

  const openEdit = (log: TeacherLog) => {
    const className = classLabelFor(log);
    setPeriodData(undefined);
    setLogToEdit({
      _id: log._id,
      classId: { _id: resolveId(log.classId) || "", name: className },
      subjectId: log.subjectId ?? undefined,
      sectionId: log.sectionId ?? undefined,
      scheduleId: resolveId(log.scheduleId) || undefined,
      startTime: log.startTime,
      endTime: log.endTime,
      unit: log.unit,
      topic: log.topic,
      description: log.description,
      methodology: log.methodology,
      methodologyOther: log.methodologyOther,
      media: log.media,
      mediaOther: log.mediaOther,
      duration: log.duration,
    });
    setDetailOpen(false);
    setDrawerOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 font-sans pb-28">
      <header className="px-6 pt-12 pb-4 flex items-center gap-3">
        <button
          onClick={() => router.push("/")}
          className="h-10 w-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center"
        >
          <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Logbook
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Your teaching session records
          </p>
        </div>
      </header>

      <main className="px-6 space-y-6">
        {/* Log a class — today or up to LOGBOOK_MAX_BACKDATE_DAYS back */}
        <section className="space-y-3">
          <div className="px-1">
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
              Log a class
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Pick a past date (up to {LOGBOOK_MAX_BACKDATE_DAYS} days back) to fill in a missed entry.
            </p>
          </div>
          <DualDateInput
            value={logDate}
            onChange={handleLogDateChange}
            min={earliestLogDate}
            max={today}
            allowClear={false}
          />
          {schoolHoliday && !logOnHoliday ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 dark:border-rose-900 dark:bg-rose-950/40">
              <div className="flex items-start gap-3">
                <CalendarOff className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
                    Holiday — {schoolHoliday.title}
                  </p>
                  <p className="text-xs text-rose-700/80 dark:text-rose-300/80 mt-0.5">
                    No classes are expected on this day, so it is not counted as a missed entry.
                  </p>
                  {loggablePeriods.length > 0 && (
                    <button
                      onClick={() => setLogOnHoliday(true)}
                      className="mt-2 text-xs font-medium text-rose-700 underline underline-offset-2 dark:text-rose-300"
                    >
                      Taught a make-up class? Log it anyway
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : scheduleLoading ? (
            <div className="h-14 rounded-xl bg-gray-100 dark:bg-gray-900 animate-pulse" />
          ) : loggablePeriods.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
              {daySchedule && daySchedule.some((p) => !p.isBreak)
                ? "Every class on this day is already logged."
                : "No classes scheduled on this day."}
            </p>
          ) : (
            <div className="space-y-2">
              {loggablePeriods.map((period, i) => (
                <button
                  key={`${period.scheduleId}-${period.startTime}-${i}`}
                  onClick={() => openCreate(period)}
                  className="w-full flex items-center gap-3 p-3 bg-white dark:bg-gray-900 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 hover:border-gray-900 dark:hover:border-gray-500 active:scale-[0.99] transition-all text-left"
                >
                  <div className="h-9 w-9 rounded-full bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                    <Plus className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-gray-100 truncate">
                      {period.subjectId?.name || "Subject"}
                    </p>
                    <p className="text-xs text-gray-500">
                      {period.classId?.name || "Class"} •{" "}
                      {formatTime(period.startTime)}
                    </p>
                  </div>
                  {isClassHoliday(period) && (
                    <Badge className="shrink-0 bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                      Holiday
                    </Badge>
                  )}
                  <ChevronRight className="h-4 w-4 text-gray-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Filters */}
        <section className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setStatus(f.value)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors border",
                  status === f.value
                    ? "bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white"
                    : "bg-white text-gray-600 border-gray-200 dark:bg-gray-900 dark:text-gray-400 dark:border-gray-800"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {RANGE_OPTIONS.map((r) => (
              <button
                key={r.value}
                onClick={() => setRangeDays(r.value)}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-medium transition-colors",
                  rangeDays === r.value
                    ? "bg-gray-200 text-gray-900 dark:bg-gray-800 dark:text-gray-100"
                    : "text-gray-500"
                )}
              >
                Last {r.label}
              </button>
            ))}
          </div>
        </section>

        {/* History list */}
        <section className="space-y-3">
          {isLoading ? (
            [0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-20 rounded-2xl bg-gray-100 dark:bg-gray-900 animate-pulse"
              />
            ))
          ) : logs.length === 0 ? (
            <Card className="rounded-2xl border-gray-200 dark:border-gray-800">
              <CardContent className="py-14 text-center">
                <div className="bg-gray-100 dark:bg-gray-800 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="h-8 w-8 text-gray-400 dark:text-gray-600" />
                </div>
                <p className="font-semibold text-gray-900 dark:text-gray-100">
                  No logs in this period
                </p>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                  Try a wider range or a different status.
                </p>
              </CardContent>
            </Card>
          ) : (
            logs.map((log) => {
              const badge = STATUS_BADGE[log.status] || {
                label: log.status,
                className: "bg-gray-100 text-gray-600",
              };
              const subjectName =
                typeof log.subjectId === "object" && log.subjectId
                  ? log.subjectId.name
                  : undefined;
              return (
                <button
                  key={log._id}
                  onClick={() => {
                    setDetailLog(log);
                    setDetailOpen(true);
                  }}
                  className="w-full flex items-center gap-3 p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md active:scale-[0.99] transition-all text-left"
                >
                  <div className="w-12 text-center shrink-0">
                    <span className="block text-xs font-bold text-gray-900 dark:text-gray-100">
                      {formatShort(log.sessionDate)}
                    </span>
                    <span className="block text-[9px] text-gray-400">
                      {bsSuffix(log.sessionDate)}
                    </span>
                    <span className="block text-[10px] text-gray-400 mt-0.5">
                      {formatTime(log.startTime)}
                    </span>
                  </div>
                  <div className="w-px h-9 bg-gray-200 dark:bg-gray-700 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {subjectName || "Subject"}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {classLabelFor(log)} • {log.topicLabel || log.unitLabel}
                    </p>
                  </div>
                  <Badge className={cn("shrink-0", badge.className)}>
                    {badge.label}
                  </Badge>
                </button>
              );
            })
          )}
        </section>
      </main>

      <BottomNav userRole={user?.role} />

      <TeacherLogDetailSheet
        log={detailLog}
        className={detailLog ? classLabelFor(detailLog) : ""}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onEdit={() => detailLog && openEdit(detailLog)}
      />

      <LogbookDrawer
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) {
            setPeriodData(undefined);
            setLogToEdit(undefined);
            refetch();
            refetchLogbooks();
          }
        }}
        periodData={periodData}
        logToEdit={logToEdit}
        sessionDate={logDate}
      />
    </div>
  );
}
