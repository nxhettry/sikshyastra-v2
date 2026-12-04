"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Wallet, CalendarDays, BookMarked, BookOpenCheck, MessageSquare, Calendar, GraduationCap, FolderOpen } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BottomNav } from "./BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { useFeatures } from "@/hooks/useFeatures";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { useStudentAttendance } from "@/hooks/useStudentAttendance";
import { useStudentFees } from "@/hooks/useStudentFees";
import { selectOutstanding } from "@/service/student-pwa/api";
import { useMyHomeworks } from "@/hooks/useHomework";
import { useNotices } from "@/hooks/useNotice";
import { NoticePreviewCard } from "@/components/pwa/NoticePreviewCard";
import { HomeworkCard } from "@/components/pwa/HomeworkCard";
import { FeesSummaryCard } from "@/components/pwa/FeesSummaryCard";
import { roleToAudience } from "@/service/notice/types";
import { format } from "date-fns";
import { useMonthPeriod } from "@/hooks/useMonthPeriod";
import { countPresentDays } from "@/lib/attendance/stats";

const QUICK_ACTIONS = [
  { icon: CalendarDays, label: "Attendance", href: "/attendance", color: "bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400" },
  { icon: Wallet, label: "Fees", href: "/fees", color: "bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400" },
  { icon: Calendar, label: "Schedule", href: "/schedule", color: "bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400" },
  { icon: GraduationCap, label: "Results", href: "/results", color: "bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400" },
  { icon: FolderOpen, label: "Study Notes", href: "/notes", color: "bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400" },
  { icon: CalendarDays, label: "Calendar", href: "/calendar", color: "bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400" },
  { icon: BookOpenCheck, label: "Courses", href: "/courses", color: "bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400", feature: "syllabus_management" },
  { icon: MessageSquare, label: "Message Box", href: "/message-box", color: "bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-400" },
];

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28 animate-pulse">
      <div className="px-6 pt-12 pb-6">
        <div className="h-14 bg-gray-200 dark:bg-gray-800 rounded-full w-48" />
      </div>
      <div className="px-6 space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
          ))}
        </div>
        <div className="h-8 bg-gray-200 dark:bg-gray-800 rounded w-40" />
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-24 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function StudentDashboard() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useStudentProfile();
  const { has: hasFeature } = useFeatures();
  const quickActions = useMemo(
    () => QUICK_ACTIONS.filter((action) => !action.feature || hasFeature(action.feature)),
    [hasFeature]
  );

  const now = new Date();
  const { range: thisMonth } = useMonthPeriod();

  const { data: attendanceData } = useStudentAttendance(thisMonth.from, thisMonth.to);
  const { data: feesData } = useStudentFees();
  // Scoped server-side to the student's own class/section — matches the
  // /homework screen so the dashboard never surfaces other classes' work.
  const { data: homeworkData } = useMyHomeworks();
  const { data: noticeData } = useNotices({ targetAudience: roleToAudience("student") });

  const userInitials = useMemo(() => {
    if (!user?.fullname) return "S";
    return user.fullname.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
  }, [user]);

  const presentDays = useMemo(
    () => (attendanceData?.logs ? countPresentDays(attendanceData.logs, thisMonth) : 0),
    [attendanceData, thisMonth],
  );

  const pendingHomework = useMemo(() => {
    if (!homeworkData?.homeworks) return 0;
    const today = format(now, "yyyy-MM-dd");
    return homeworkData.homeworks.filter((h) => {
      const due = (h as { dueDate?: string }).dueDate;
      return !due || due >= today;
    }).length;
  }, [homeworkData, now]);

  const balance = selectOutstanding(feesData);
  const notices = useMemo(() => {
    const list = (noticeData as { notices?: unknown[] } | null)?.notices ?? [];
    return list.slice(0, 2) as Array<{
      _id: string; title: string; content: string; type: string;
      priority: string; isPinned: boolean; createdAt: string;
    }>;
  }, [noticeData]);

  const todayHomework = useMemo(() => {
    if (!homeworkData?.homeworks) return [];
    const today = format(now, "yyyy-MM-dd");
    return (homeworkData.homeworks as Array<{
      _id: string; title: string; description?: string; subjectId?: { name?: string } | string;
      classLabel?: string; sectionLabel?: string; assignedDate?: string; dueDate?: string; attachments?: string[];
    }>)
      .filter((h) => !h.dueDate || h.dueDate >= today)
      .slice(0, 3);
  }, [homeworkData, now]);

  if (authLoading || profileLoading) return <DashboardSkeleton />;


  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      {/* Header */}
      <header className="px-6 pt-12 pb-6 flex justify-between items-center">
        <div className="flex items-center gap-3 bg-white dark:bg-gray-900 pl-2 pr-4 py-2 rounded-full border dark:border-gray-800 shadow-sm">
          <Avatar className="h-8 w-8 bg-blue-100 dark:bg-blue-900">
            <AvatarImage src={profile?.photoUrl ?? undefined} alt={user?.fullname || "Student"} className="object-cover" />
            <AvatarFallback className="text-blue-700 dark:text-blue-300 font-bold text-sm">
              {userInitials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-bold text-gray-900 dark:text-gray-100 leading-none">
              {user?.fullname || "Student"}
            </p>
            {profile?.classId && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {profile.rollNumber ? `Roll #${profile.rollNumber}` : "Student"}
              </p>
            )}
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
        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-3 text-center">
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{presentDays}</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 leading-tight">Days Present</p>
          </div>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-3 text-center">
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{pendingHomework}</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 leading-tight">Pending HW</p>
          </div>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-3 text-center">
            <p className="text-lg font-bold text-red-600 dark:text-red-400">
              {balance != null ? `Rs.${balance.toLocaleString("en-NP")}` : "—"}
            </p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 leading-tight">Due Balance</p>
          </div>
        </div>

        {/* Fee Alert if balance due */}
        {balance != null && balance > 0 && (
          <FeesSummaryCard
            currentBalance={balance}
            totalCharges={feesData?.admission?.totalCharges}
            totalPaid={feesData?.admission?.totalPaid}
          />
        )}

        {/* Quick Actions */}
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-3">Quick Access</h3>
          <div className="grid grid-cols-3 gap-2">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link key={action.href} href={action.href}>
                  <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-3 flex flex-col items-center gap-2">
                    <div className={`p-2 rounded-xl ${action.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-[10px] font-medium text-gray-700 dark:text-gray-300 text-center leading-tight">
                      {action.label}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Today's/Upcoming Homework */}
        {todayHomework.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">Homework</h3>
              <Link href="/homework" className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                See all
              </Link>
            </div>
            <div className="space-y-3">
              {todayHomework.map((hw) => {
                const subjectName = typeof hw.subjectId === "object" && hw.subjectId !== null
                  ? (hw.subjectId as { name?: string }).name
                  : undefined;
                return (
                  <HomeworkCard
                    key={hw._id}
                    title={hw.title}
                    description={hw.description}
                    subjectLabel={subjectName}
                    assignedDate={hw.assignedDate}
                    dueDate={hw.dueDate}
                    attachments={hw.attachments}
                    href={`/homework/${hw._id}`}
                  />
                );
              })}
            </div>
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

        {/* Empty state */}
        {todayHomework.length === 0 && notices.length === 0 && (
          <div className="text-center py-12">
            <BookMarked className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-700" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">All caught up!</p>
            <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">No pending homework or notices</p>
          </div>
        )}
      </main>

      <BottomNav userRole="student" />
    </div>
  );
}
