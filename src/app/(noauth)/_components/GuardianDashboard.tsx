"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CalendarDays, ChevronRight, Users, GraduationCap, FolderOpen } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BottomNav } from "./BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { useLinkedStudents } from "@/hooks/useLinkedStudents";
import { useChildAccount, useChildAttendance } from "@/hooks/useChildData";
import { useNotices } from "@/hooks/useNotice";
import { NoticePreviewCard } from "@/components/pwa/NoticePreviewCard";
import { roleToAudience } from "@/service/notice/types";
import { LinkedStudentData, selectOutstanding } from "@/service/student-pwa/api";
import { useMonthPeriod } from "@/hooks/useMonthPeriod";
import { countPresentDays } from "@/lib/attendance/stats";
import { cn } from "@/lib/utils";

function ChildCard({ student }: { student: LinkedStudentData }) {
  const { range: thisMonth } = useMonthPeriod();

  const { data: account } = useChildAccount(student.studentUserId);
  const { data: attendance } = useChildAttendance(student.studentUserId, thisMonth.from, thisMonth.to);

  const balance = selectOutstanding(account);
  const presentDays = useMemo(
    () => (attendance?.logs ? countPresentDays(attendance.logs, thisMonth) : 0),
    [attendance, thisMonth],
  );

  const initials = student.fullname.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <Link href={`/children/${student.studentUserId}`}>
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 hover:border-gray-300 dark:hover:border-gray-700 transition-colors active:scale-[0.99]">
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12 bg-blue-100 dark:bg-blue-900 shrink-0">
            <AvatarFallback className="text-blue-700 dark:text-blue-300 font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">
              {student.fullname}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {student.rollNumber ? `Roll #${student.rollNumber}` : student.relationship}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-gray-400 shrink-0" />
        </div>

        <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
          <div>
            <p className="text-[10px] text-gray-400 dark:text-gray-500">Attendance (this month)</p>
            <p className="text-sm font-semibold text-green-600 dark:text-green-400">
              {presentDays} days
            </p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 dark:text-gray-500">Due Balance</p>
            <p className={cn("text-sm font-semibold", balance != null && balance > 0 ? "text-red-600 dark:text-red-400" : "text-gray-600 dark:text-gray-400")}>
              {balance != null ? `Rs. ${balance.toLocaleString("en-NP")}` : "—"}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}

interface LinkCardProps {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  title: string;
  hint: string;
}

function LinkCard({ href, icon: Icon, tone, title, hint }: LinkCardProps) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 hover:border-gray-300 dark:hover:border-gray-700 transition-colors"
    >
      <div className={`p-2 rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 dark:text-gray-100">{title}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{hint}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-gray-400 shrink-0" />
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28 animate-pulse">
      <div className="px-6 pt-12 pb-6">
        <div className="h-14 bg-gray-200 dark:bg-gray-800 rounded-full w-48" />
      </div>
      <div className="px-6 space-y-4">
        <div className="h-24 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
        <div className="h-8 bg-gray-200 dark:bg-gray-800 rounded w-32" />
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-32 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function GuardianDashboard() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { data: children, isLoading: childrenLoading } = useLinkedStudents();
  const { data: noticeData } = useNotices({ targetAudience: roleToAudience("parent") });

  const userInitials = useMemo(() => {
    if (!user?.fullname) return "P";
    return user.fullname.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
  }, [user]);

  const notices = useMemo(() => {
    const list = (noticeData as { notices?: unknown[] } | null)?.notices ?? [];
    return list.slice(0, 2) as Array<{
      _id: string; title: string; content: string; type: string;
      priority: string; isPinned: boolean; createdAt: string;
    }>;
  }, [noticeData]);

  if (authLoading || childrenLoading) return <DashboardSkeleton />;

  const childList = children ?? [];

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      {/* Header */}
      <header className="px-6 pt-12 pb-6 flex justify-between items-center">
        <div className="flex items-center gap-3 bg-white dark:bg-gray-900 pl-2 pr-4 py-2 rounded-full border dark:border-gray-800 shadow-sm">
          <Avatar className="h-8 w-8 bg-purple-100 dark:bg-purple-900">
            <AvatarFallback className="text-purple-700 dark:text-purple-300 font-bold text-sm">
              {userInitials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-bold text-gray-900 dark:text-gray-100 leading-none">
              {user?.fullname || "Parent"}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Guardian</p>
          </div>
        </div>
        <Button
          size="icon"
          variant="outline"
          onClick={() => router.push("/notification")}
          className="h-12 w-12 rounded-xl border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900"
        >
          <Bell className="h-5 w-5 text-gray-700 dark:text-gray-300" />
        </Button>
      </header>

      <main className="px-6 space-y-6">
        {/* Children Section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Users className="h-4 w-4" /> My Children
              {childList.length > 0 && (
                <Badge variant="secondary" className="text-xs">{childList.length}</Badge>
              )}
            </h3>
            {childList.length > 0 && (
              <Link href="/children" className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                View all
              </Link>
            )}
          </div>

          {childList.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
              <GraduationCap className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-700" />
              <p className="text-gray-500 dark:text-gray-400 font-medium">No children linked</p>
              <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">
                Contact the school to link your children to this account
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {childList.slice(0, 3).map((child) => (
                <ChildCard key={child.studentUserId} student={child} />
              ))}
            </div>
          )}
        </div>

        {childList.length > 0 && (
          <div className="space-y-3">
            <LinkCard
              href="/notes"
              icon={FolderOpen}
              tone="bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400"
              title="Study Notes"
              hint="Notes teachers shared with your children's classes"
            />
            <LinkCard
              href="/calendar"
              icon={CalendarDays}
              tone="bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400"
              title="School Calendar"
              hint="Holidays, events and exam dates"
            />
          </div>
        )}

        {/* Notices */}
        {notices.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">Notices</h3>
              <Link href="/notification" className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                See all
              </Link>
            </div>
            <div className="space-y-3">
              {notices.map((notice) => (
                <NoticePreviewCard
                  key={notice._id}
                  id={notice._id}
                  title={notice.title}
                  content={notice.content}
                  type={notice.type}
                  priority={notice.priority}
                  isPinned={notice.isPinned}
                  createdAt={notice.createdAt}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      <BottomNav userRole="parent" />
    </div>
  );
}
