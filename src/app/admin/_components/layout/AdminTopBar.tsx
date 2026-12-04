"use client";

import { BookOpen, HelpCircle, Menu } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { AdminSearchDialog } from "./AdminSearchDialog";
import { AdminNotificationsMenu } from "./AdminNotificationsMenu";
import { AdminUserMenu } from "./AdminUserMenu";
import { AcademicYearSwitcher } from "./AcademicYearSwitcher";
import { AcademicTermSwitcher } from "./AcademicTermSwitcher";

interface AdminTopBarProps {
  onOpenMobileSidebar: () => void;
}

export function AdminTopBar({ onOpenMobileSidebar }: AdminTopBarProps) {
  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-3 border-b bg-white px-4 dark:border-gray-700 dark:bg-gray-800 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 md:hidden"
        onClick={onOpenMobileSidebar}
      >
        <Menu className="h-6 w-6" />
      </Button>

      <Link
        href="/admin"
        className="flex shrink-0 items-center gap-2"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-600 text-white">
          <BookOpen className="h-4.5 w-4.5" />
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="block text-base font-bold text-gray-900 dark:text-white">
            Sikshyastra
          </span>
          <span className="block text-[11px] text-gray-500 dark:text-gray-400">
            Smarter Schools. Brighter Futures.
          </span>
        </span>
      </Link>

      <div className="flex flex-1 justify-center px-2">
        <AdminSearchDialog />
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <AcademicYearSwitcher />
        <AcademicTermSwitcher />
        <AdminNotificationsMenu />
        <Button
          variant="ghost"
          size="icon"
          className="text-gray-500 dark:text-gray-400"
          title="Help"
          onClick={() => toast.info("Help center is coming soon.")}
        >
          <HelpCircle className="h-5 w-5" />
        </Button>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <AdminUserMenu />
      </div>
    </header>
  );
}
