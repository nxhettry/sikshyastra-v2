"use client";

import Link from "next/link";
import { Calendar, Clock, Paperclip, BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { isDuplicateSection } from "@/lib/class-label";
import { format, parseISO, isPast, isToday } from "date-fns";
import { bsSuffix } from "@/lib/bs-format";

interface HomeworkCardProps {
  title: string;
  description?: string | null;
  subjectLabel?: string;
  classLabel?: string;
  sectionLabel?: string;
  assignedDate?: string | null;
  dueDate?: string | null;
  attachments?: string[];
  /** When set, the card becomes a link to the homework detail page. */
  href?: string;
  className?: string;
}

// A homework is active the moment it's posted and stays active until its due
// (end) date passes — so the status only distinguishes overdue / due today /
// active. There is no "upcoming" state.
const getDueStatus = (dueDate?: string | null) => {
  if (!dueDate) return "active";
  try {
    const d = parseISO(dueDate);
    if (isToday(d)) return "today";
    if (isPast(d)) return "overdue";
    return "active";
  } catch {
    return "active";
  }
};

export function HomeworkCard({
  title,
  description,
  subjectLabel,
  classLabel,
  sectionLabel,
  assignedDate,
  dueDate,
  attachments = [],
  href,
  className,
}: HomeworkCardProps) {
  const dueStatus = getDueStatus(dueDate);

  const card = (
    <div
      className={cn(
        "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 space-y-3",
        href && "transition-colors hover:border-gray-300 dark:hover:border-gray-700 active:scale-[0.99]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-3">
          <div className="bg-blue-50 dark:bg-blue-950 p-2 rounded-xl shrink-0">
            <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm leading-snug">
              {title}
            </p>
            {subjectLabel && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {subjectLabel}
                {(classLabel || sectionLabel) && (
                  <span className="ml-1">
                    · {classLabel}
                    {sectionLabel && !isDuplicateSection(classLabel, sectionLabel) ? ` (${sectionLabel})` : ""}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>
        <Badge
          variant="outline"
          className={cn(
            "text-[10px] shrink-0",
            dueStatus === "overdue" &&
              "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400",
            dueStatus === "today" &&
              "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-400",
            dueStatus === "active" &&
              "border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-400"
          )}
        >
          {dueStatus === "overdue" ? "Overdue" : dueStatus === "today" ? "Due today" : "Active"}
        </Badge>
      </div>

      {description && (
        <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
          {description}
        </p>
      )}

      <div className="flex items-center gap-3 flex-wrap">
        {assignedDate && (
          <span className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
            <Calendar className="h-3 w-3" />
            {format(parseISO(assignedDate), "MMM d")}
            {bsSuffix(assignedDate)}
          </span>
        )}
        {dueDate && (
          <span
            className={cn(
              "flex items-center gap-1 text-[11px]",
              dueStatus === "overdue"
                ? "text-red-600 dark:text-red-400"
                : "text-gray-500 dark:text-gray-400"
            )}
          >
            <Clock className="h-3 w-3" />
            Due {format(parseISO(dueDate), "MMM d")}
            {bsSuffix(dueDate)}
          </span>
        )}
        {attachments.length > 0 && (
          <span className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
            <Paperclip className="h-3 w-3" />
            {attachments.length}
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {card}
      </Link>
    );
  }

  return card;
}
