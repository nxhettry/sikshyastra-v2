"use client";

import { memo } from "react";
import { CalendarClock, Pencil, Trash2, UserRound } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { isDuplicateSection } from "@/lib/class-label";
import { bsSuffix } from "@/lib/bs-format";
import type { ClassNote } from "@/service/class-note/api";
import { NoteAttachmentList } from "./NoteAttachmentList";

interface NoteCardProps {
  note: ClassNote;
  showTeacher?: boolean;
  onEdit?: (note: ClassNote) => void;
  onDelete?: (note: ClassNote) => void;
}

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
  bsSuffix(value);

export const classLine = (note: ClassNote) => {
  const section =
    note.sectionLabel && !isDuplicateSection(note.classLabel, note.sectionLabel)
      ? ` (${note.sectionLabel})`
      : "";
  return `${note.subject?.name ?? "Subject"} · ${note.classLabel}${section}`;
};

export const NoteCard = memo(function NoteCard({ note, showTeacher, onEdit, onDelete }: NoteCardProps) {
  return (
    <Card className="rounded-2xl border-gray-200 dark:border-gray-800 shadow-sm">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">{note.title}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{classLine(note)}</p>
          </div>
          {(onEdit || onDelete) && (
            <div className="flex items-center gap-1 shrink-0">
              {onEdit && (
                <button
                  onClick={() => onEdit(note)}
                  aria-label="Edit notes"
                  className="h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-800 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(note)}
                  aria-label="Delete notes"
                  className="h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-800 flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {note.description && (
          <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-line">{note.description}</p>
        )}

        <NoteAttachmentList attachments={note.attachments} />

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-500 dark:text-gray-400">
          <span className="inline-flex items-center gap-1">
            <CalendarClock className="h-3.5 w-3.5" />
            {formatDate(note.createdAt)}
          </span>
          {showTeacher && note.teacher && (
            <span className="inline-flex items-center gap-1">
              <UserRound className="h-3.5 w-3.5" />
              {note.teacher.fullname}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
});
