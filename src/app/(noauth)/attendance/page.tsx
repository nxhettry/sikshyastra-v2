"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BottomNav } from "../_components/BottomNav";
import { MonthlyAttendance } from "@/components/pwa/MonthlyAttendance";
import { useStudentAttendance } from "@/hooks/useStudentAttendance";
import { useAuth } from "@/hooks/useAuth";
import { useMonthPeriod } from "@/hooks/useMonthPeriod";

const NO_LOGS: never[] = [];

export default function AttendancePage() {
  const router = useRouter();
  const { user } = useAuth();
  const period = useMonthPeriod();
  const { data, isLoading } = useStudentAttendance(period.range.from, period.range.to);

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      <header className="px-6 pt-12 pb-6 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="h-10 w-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center"
        >
          <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Attendance</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Monthly view</p>
        </div>
      </header>

      <main className="px-6">
        <MonthlyAttendance period={period} logs={data?.logs ?? NO_LOGS} isLoading={isLoading} />
      </main>

      <BottomNav userRole={user?.role} />
    </div>
  );
}
