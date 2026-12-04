"use client";

import { memo, useCallback } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type CalendarSystem, formatDayInline } from "@/lib/calendar";
import { EVENT_TYPE_META, formatEventSpan } from "@/lib/calendar-events";
import type { CalendarEvent } from "@/service/calendar/api";
import { cn } from "@/lib/utils";

interface CalendarEventItemProps {
  event: CalendarEvent;
  system: CalendarSystem;
  /** Resolves targeted class ids to labels; omitted for viewers who only see their own classes. */
  classLabel?: (id: string) => string;
  onEdit?: (event: CalendarEvent) => void;
  onDelete?: (event: CalendarEvent) => void;
}

export const CalendarEventItem = memo(function CalendarEventItem({
  event,
  system,
  classLabel,
  onEdit,
  onDelete,
}: CalendarEventItemProps) {
  const meta = EVENT_TYPE_META[event.type];
  const handleEdit = useCallback(() => onEdit?.(event), [event, onEdit]);
  const handleDelete = useCallback(() => onDelete?.(event), [event, onDelete]);
  const formatDay = useCallback((key: string) => formatDayInline(system, key), [system]);

  return (
    <li className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
      <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", meta.dot)} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-gray-900 dark:text-gray-100">{event.title}</p>
          <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-medium", meta.chip)}>{meta.label}</span>
        </div>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{formatEventSpan(event, formatDay)}</p>
        {classLabel && (
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            {event.classIds.length === 0 ? "Whole school" : event.classIds.map(classLabel).join(", ")}
          </p>
        )}
        {event.description && (
          <p className="mt-1 whitespace-pre-line text-sm text-gray-600 dark:text-gray-300">{event.description}</p>
        )}
      </div>
      {(onEdit || onDelete) && (
        <div className="flex shrink-0 gap-1">
          {onEdit && (
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleEdit} aria-label={`Edit ${event.title}`}>
              <Pencil className="h-4 w-4" />
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-600 hover:text-red-700"
              onClick={handleDelete}
              aria-label={`Delete ${event.title}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </li>
  );
});
