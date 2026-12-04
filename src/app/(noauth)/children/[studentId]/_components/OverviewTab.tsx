"use client";

import { useMemo } from "react";
import Link from "next/link";
import { CalendarDays, GraduationCap, Wallet } from "lucide-react";
import { useChildAccount, useChildAttendance, useChildResults } from "@/hooks/useChildData";
import { selectOutstanding } from "@/service/student-pwa/api";
import { useMonthPeriod } from "@/hooks/useMonthPeriod";
import { countPresentDays } from "@/lib/attendance/stats";
import { cn } from "@/lib/utils";

const fmt = (n?: number | null) =>
  n == null ? "—" : `Rs. ${n.toLocaleString("en-NP")}`;

function StatCard({ icon: Icon, label, value, colorClass }: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
  colorClass: string;
}) {
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 flex items-center gap-3">
      <div className={cn("p-2 rounded-xl", colorClass)}>
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-[10px] text-gray-500 dark:text-gray-400">{label}</p>
        <p className="font-bold text-gray-900 dark:text-gray-100">{value}</p>
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-16 bg-gray-100 dark:bg-gray-900 rounded-2xl" />
      ))}
    </div>
  );
}

export function OverviewTab({ studentUserId }: { studentUserId: string }) {
  const { range: thisMonth } = useMonthPeriod();

  const { data: account, isLoading: accountLoading } = useChildAccount(studentUserId);
  const { data: attendance, isLoading: attendanceLoading } = useChildAttendance(
    studentUserId,
    thisMonth.from,
    thisMonth.to,
  );
  const { data: results, isLoading: resultsLoading } = useChildResults(studentUserId);

  const presentDays = useMemo(
    () => (attendance?.logs ? countPresentDays(attendance.logs, thisMonth) : 0),
    [attendance, thisMonth],
  );

  const balance = selectOutstanding(account);
  const resultCount = results?.results?.length ?? 0;
  const passedCount = results?.results?.filter(
    (r) => r.passStatus?.toLowerCase() === "pass"
  ).length ?? 0;

  const isLoading = accountLoading || attendanceLoading || resultsLoading;

  if (isLoading) return <Skeleton />;

  return (
    <div className="space-y-3">
      <StatCard
        icon={CalendarDays}
        label="Present this month"
        value={`${presentDays} days`}
        colorClass="bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400"
      />
      <StatCard
        icon={Wallet}
        label="Outstanding balance"
        value={fmt(balance)}
        colorClass={
          balance != null && balance > 0
            ? "bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400"
            : "bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400"
        }
      />
      {resultCount > 0 && (
        <StatCard
          icon={GraduationCap}
          label="Exam results"
          value={`${passedCount}/${resultCount} passed`}
          colorClass="bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400"
        />
      )}

      {/* Quick links */}
      <div className="pt-2">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Quick access</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "View Attendance", tab: "attendance" },
            { label: "View Fees", tab: "fees" },
            { label: "View Exams", tab: "exams" },
            { label: "View Homework", tab: "homework" },
          ].map(({ label, tab }) => (
            <button
              key={tab}
              className="text-center py-3 px-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-700 transition-colors"
              onClick={() => {
                const event = new CustomEvent("change-tab", { detail: tab });
                document.dispatchEvent(event);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
