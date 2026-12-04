"use client";

import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Notification delivery (unread counts, real events) isn't wired up yet —
// this renders the shell so the layout matches the target design.
export function AdminNotificationsMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative text-gray-500 dark:text-gray-400">
          <Bell className="h-5 w-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3 dark:border-gray-700">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">Notifications</p>
        </div>
        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
          <CheckCheck className="h-6 w-6 text-gray-300 dark:text-gray-600" />
          <p className="text-sm text-gray-500 dark:text-gray-400">You&apos;re all caught up</p>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
