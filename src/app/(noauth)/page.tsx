"use client";

import { useAuth } from "@/hooks/useAuth";
import { TeacherDashboard } from "./_components/TeacherDashboard";
import { StudentDashboard } from "./_components/StudentDashboard";
import { GuardianDashboard } from "./_components/GuardianDashboard";

export default function DashboardPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-40 w-40 rounded-full bg-amber-200/30 dark:bg-amber-500/20 blur-3xl animate-pulse absolute" />
          <div className="flex gap-2">
            <div className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-500 animate-bounce [animation-delay:-0.3s]" />
            <div className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-500 animate-bounce [animation-delay:-0.15s]" />
            <div className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-500 animate-bounce" />
          </div>
        </div>
      </div>
    );
  }

  if (user?.role === "student") return <StudentDashboard />;
  if (user?.role === "parent") return <GuardianDashboard />;
  return <TeacherDashboard />;
}
