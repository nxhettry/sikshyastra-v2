"use client";

import { useCallback, type ComponentType } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BarChart3, BookOpen, CalendarCheck, CalendarClock, GraduationCap, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ActivityReport } from "./reports/activity/ActivityReport";
import { AttendanceReport } from "./reports/attendance/AttendanceReport";
import { LogbookReport } from "./reports/logbook/LogbookReport";
import { PerformanceReport } from "./reports/performance/PerformanceReport";
import { ScheduleReport } from "./reports/schedule/ScheduleReport";

interface ReportDefinition {
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  view: ComponentType<{ onBack: () => void }>;
}

const REPORTS = {
  attendance: {
    title: "Attendance Report",
    description: "Student and staff attendance, low-attendance follow-ups",
    icon: CalendarCheck,
    view: AttendanceReport,
  },
  logbook: {
    title: "Logbook Report",
    description: "Teaching activity, review status, compliance and syllabus coverage",
    icon: BookOpen,
    view: LogbookReport,
  },
  performance: {
    title: "Performance Report",
    description: "Exam results by class, subject and student",
    icon: GraduationCap,
    view: PerformanceReport,
  },
  schedule: {
    title: "Schedule Report",
    description: "Teaching load, class coverage and timetable clashes",
    icon: CalendarClock,
    view: ScheduleReport,
  },
  activity: {
    title: "User Activity Report",
    description: "Logins by day, role and device, and inactive accounts",
    icon: LogIn,
    view: ActivityReport,
  },
} satisfies Record<string, ReportDefinition>;

type ReportId = keyof typeof REPORTS;

const REPORT_IDS = Object.keys(REPORTS) as ReportId[];

const isReportId = (value: string | null): value is ReportId => !!value && Object.hasOwn(REPORTS, value);

export function ReportsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("report");
  const activeReport = isReportId(requested) ? requested : null;

  const openReport = useCallback(
    (id: ReportId | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (id) params.set("report", id);
      else params.delete("report");
      router.push(`/admin?${params.toString()}`);
    },
    [router, searchParams]
  );

  const closeReport = useCallback(() => openReport(null), [openReport]);

  if (activeReport) {
    const ActiveView = REPORTS[activeReport].view;
    return <ActiveView onBack={closeReport} />;
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Reports</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Open a report to filter it and export tables as CSV or PDF
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORT_IDS.map((id) => {
          const { title, description, icon: Icon } = REPORTS[id];
          return (
            <Card
              key={id}
              className="p-6 hover:shadow-md transition-shadow dark:bg-gray-800 dark:border-gray-700"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-50 dark:bg-blue-900/50 rounded-lg">
                  <Icon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{description}</p>
                  <Button variant="outline" size="sm" className="w-full gap-2" onClick={() => openReport(id)}>
                    <BarChart3 className="h-4 w-4" />
                    Open report
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
