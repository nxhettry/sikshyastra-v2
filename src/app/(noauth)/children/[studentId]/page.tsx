"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BottomNav } from "../../_components/BottomNav";
import { useLinkedStudents } from "@/hooks/useLinkedStudents";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { OverviewTab } from "./_components/OverviewTab";
import { AttendanceTab } from "./_components/AttendanceTab";
import { ExamResultsTab } from "./_components/ExamResultsTab";
import { FeesTab } from "./_components/FeesTab";
import { HomeworkTab } from "./_components/HomeworkTab";
import { CoursesTab } from "./_components/CoursesTab";

type TabKey = "overview" | "attendance" | "exams" | "courses" | "fees" | "homework";

const TABS: { key: TabKey; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "attendance", label: "Attendance" },
  { key: "exams", label: "Exams" },
  { key: "courses", label: "Courses" },
  { key: "fees", label: "Fees" },
  { key: "homework", label: "Homework" },
];

export default function ChildDetailPage() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.studentId as string;

  const { user } = useAuth();
  const { data: children } = useLinkedStudents();
  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  const child = useMemo(
    () => children?.find((c) => c.studentUserId === studentId),
    [children, studentId]
  );

  const initials = useMemo(() => {
    if (!child?.fullname) return "C";
    return child.fullname.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  }, [child]);

  const handleTabChange = useCallback((tab: string) => {
    if (TABS.some((t) => t.key === tab)) setActiveTab(tab as TabKey);
  }, []);

  useEffect(() => {
    const listener = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      handleTabChange(customEvent.detail);
    };
    document.addEventListener("change-tab", listener);
    return () => document.removeEventListener("change-tab", listener);
  }, [handleTabChange]);

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      {/* Header */}
      <header className="px-6 pt-12 pb-5">
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => router.back()}
            className="h-10 w-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center"
          >
            <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
          </button>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center shrink-0">
              <span className="text-blue-700 dark:text-blue-300 font-bold text-sm">{initials}</span>
            </div>
            <div>
              <p className="font-bold text-gray-900 dark:text-gray-100 leading-tight">
                {child?.fullname ?? "Child"}
              </p>
              {child?.rollNumber && (
                <p className="text-xs text-gray-500 dark:text-gray-400">Roll #{child.rollNumber}</p>
              )}
            </div>
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 overflow-x-auto pb-0.5 -mx-6 px-6 scrollbar-none">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "flex-shrink-0 h-9 px-4 rounded-full text-xs font-medium transition-colors",
                activeTab === tab.key
                  ? "bg-black dark:bg-white text-white dark:text-black"
                  : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Tab content */}
      <main className="px-6">
        {activeTab === "overview" && <OverviewTab studentUserId={studentId} />}
        {activeTab === "attendance" && <AttendanceTab studentUserId={studentId} />}
        {activeTab === "exams" && <ExamResultsTab studentUserId={studentId} />}
        {activeTab === "courses" && <CoursesTab studentUserId={studentId} />}
        {activeTab === "fees" && <FeesTab studentUserId={studentId} />}
        {activeTab === "homework" && <HomeworkTab studentUserId={studentId} />}
      </main>

      <BottomNav userRole={user?.role} />
    </div>
  );
}
