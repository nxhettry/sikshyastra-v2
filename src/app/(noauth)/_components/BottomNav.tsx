"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  UserRound,
  BookOpen,
  GraduationCap,
  ClipboardList,
  Bell,
  Calendar,
  Users,
  BookMarked,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomNavProps {
  userRole?: string;
}

type NavItem = { href: string; icon: typeof Home; label: string };

const ACCOUNT: NavItem = { href: "/profile", icon: UserRound, label: "Account" };

// Homework, courses, salary and messages stay on the Home quick actions.
const teacherNavItems: NavItem[] = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/schedule", icon: Calendar, label: "Schedule" },
  { href: "/grading", icon: GraduationCap, label: "Grading" },
  { href: "/logbook", icon: BookOpen, label: "Logbook" },
  ACCOUNT,
];

const coordinatorNavItems: NavItem[] = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/schedule", icon: Calendar, label: "Schedule" },
  { href: "/logs", icon: ClipboardList, label: "Logs" },
  ACCOUNT,
];

const studentNavItems: NavItem[] = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/homework", icon: BookMarked, label: "Homework" },
  { href: "/schedule", icon: Calendar, label: "Schedule" },
  { href: "/notification", icon: Bell, label: "Notices" },
  ACCOUNT,
];

const parentNavItems: NavItem[] = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/children", icon: Users, label: "Children" },
  { href: "/schedule", icon: Calendar, label: "Schedule" },
  { href: "/notification", icon: Bell, label: "Notices" },
  ACCOUNT,
];

const NAV_BY_ROLE: Record<string, NavItem[]> = {
  student: studentNavItems,
  parent: parentNavItems,
  guardian: parentNavItems,
  coordinator: coordinatorNavItems,
};

export function BottomNav({ userRole }: BottomNavProps) {
  const pathname = usePathname();

  const navItems = (userRole && NAV_BY_ROLE[userRole]) || teacherNavItems;

  return (
    <div className="fixed bottom-0 left-0 right-0 p-4 bg-linear-to-t from-white dark:from-gray-950 via-white dark:via-gray-950 to-transparent pointer-events-none">
      <nav className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xl rounded-4 h-20 flex justify-around items-center px-2 pointer-events-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center w-full gap-1 transition-colors",
                isActive
                  ? "text-black dark:text-white"
                  : "text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400"
              )}
            >
              {isActive ? (
                <div className="bg-black/5 dark:bg-white/10 p-1.5 rounded-xl">
                  <Icon className="h-6 w-6 stroke-[2.5]" />
                </div>
              ) : (
                <Icon className="h-6 w-6" />
              )}
              <span
                className={cn(
                  "text-[10px]",
                  isActive ? "font-bold" : "font-medium"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
