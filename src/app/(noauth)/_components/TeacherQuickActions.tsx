"use client";

import { memo, useMemo } from "react";
import Link from "next/link";
import { BookMarked, BookOpen, BookOpenCheck, CalendarDays, FolderOpen, GraduationCap, MessageSquare, Wallet } from "lucide-react";
import { useFeatures } from "@/hooks/useFeatures";

interface QuickAction {
  href: string;
  label: string;
  icon: typeof BookOpen;
  tone: string;
  roles?: string[];
  feature?: string;
}

const ACTIONS: QuickAction[] = [
  { href: "/logbook", label: "Logbook", icon: BookOpen, tone: "bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400" },
  { href: "/grading", label: "Grading", icon: GraduationCap, tone: "bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-400" },
  { href: "/homework", label: "Homework", icon: BookMarked, tone: "bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400" },
  { href: "/notes", label: "Study Notes", icon: FolderOpen, tone: "bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400" },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, tone: "bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400" },
  {
    href: "/courses",
    label: "Course Progress",
    icon: BookOpenCheck,
    tone: "bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400",
    feature: "syllabus_management",
  },
  {
    href: "/salary",
    label: "My Salary",
    icon: Wallet,
    tone: "bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400",
    feature: "staff_payroll",
  },
  {
    href: "/message-box",
    label: "Messages",
    icon: MessageSquare,
    tone: "bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400",
    roles: ["principal", "viceprincipal"],
  },
];

export const TeacherQuickActions = memo(function TeacherQuickActions({ role }: { role?: string }) {
  const { has } = useFeatures();

  const visible = useMemo(
    () =>
      ACTIONS.filter(
        (action) =>
          (!action.roles || (role != null && action.roles.includes(role))) &&
          (!action.feature || has(action.feature))
      ),
    [role, has]
  );

  return (
    <div className="grid grid-cols-2 gap-4">
      {visible.map(({ href, label, icon: Icon, tone }) => (
        <Link
          key={href}
          href={href}
          className="py-6 flex flex-col items-center gap-3 rounded-2xl border bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 hover:border-gray-900 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all"
        >
          <div className={`h-10 w-10 rounded-full flex items-center justify-center ${tone}`}>
            <Icon className="h-5 w-5" />
          </div>
          <span className="font-medium text-gray-700 dark:text-gray-300">{label}</span>
        </Link>
      ))}
    </div>
  );
});
