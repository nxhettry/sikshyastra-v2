"use client";

import Link from "next/link";
import { Bell, AlertTriangle, Calendar, Megaphone, Pin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatDistanceToNow, parseISO } from "date-fns";

interface NoticePreviewCardProps {
  id: string;
  title: string;
  content?: string;
  type: string;
  priority: string;
  isPinned?: boolean;
  createdAt: string;
  className?: string;
}

const typeConfig: Record<string, { icon: typeof Bell; colors: string }> = {
  announcement: {
    icon: Megaphone,
    colors: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400",
  },
  alert: {
    icon: AlertTriangle,
    colors: "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400",
  },
  warning: {
    icon: AlertTriangle,
    colors: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  },
  event: {
    icon: Calendar,
    colors: "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400",
  },
};

const priorityBadge: Record<string, { label: string; className: string }> = {
  urgent: {
    label: "Urgent",
    className: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400 border-red-200 dark:border-red-800",
  },
  high: {
    label: "High",
    className: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 border-amber-200 dark:border-amber-800",
  },
  normal: { label: "Normal", className: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border-gray-200 dark:border-gray-700" },
};

export function NoticePreviewCard({
  id,
  title,
  content,
  type,
  priority,
  isPinned,
  createdAt,
  className,
}: NoticePreviewCardProps) {
  const config = typeConfig[type] ?? typeConfig.announcement;
  const Icon = config.icon;
  const badge = priorityBadge[priority] ?? priorityBadge.normal;

  return (
    <Link href={`/notification/${id}`}>
      <div
        className={cn(
          "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 space-y-2 hover:border-gray-300 dark:hover:border-gray-700 transition-colors",
          className
        )}
      >
        <div className="flex items-start gap-3">
          <div className={cn("p-2 rounded-xl shrink-0", config.colors)}>
            <Icon className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              {isPinned && <Pin className="h-3 w-3 text-gray-400 dark:text-gray-600 shrink-0" />}
              <p className="font-semibold text-sm text-gray-900 dark:text-gray-100 truncate">
                {title}
              </p>
            </div>
            {content && (
              <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mt-0.5">
                {content}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <Badge variant="outline" className={cn("text-[10px]", badge.className)}>
            {badge.label}
          </Badge>
          <span className="text-[10px] text-gray-400 dark:text-gray-600">
            {formatDistanceToNow(parseISO(createdAt), { addSuffix: true })}
          </span>
        </div>
      </div>
    </Link>
  );
}
