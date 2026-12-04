"use client";

import { useMemo, useState } from "react";
import { FolderOpen, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { ClassNote } from "@/service/class-note/api";
import { NoteCard } from "./NoteCard";

interface NotesListProps {
  notes: ClassNote[];
  isLoading: boolean;
  emptyTitle: string;
  emptyHint: string;
  showTeacher?: boolean;
  onEdit?: (note: ClassNote) => void;
  onDelete?: (note: ClassNote) => void;
}

const ALL_SUBJECTS = "";

/** Subject chips + debounced search over an already-fetched list of notes. */
export function NotesList({
  notes,
  isLoading,
  emptyTitle,
  emptyHint,
  showTeacher,
  onEdit,
  onDelete,
}: NotesListProps) {
  const [subjectId, setSubjectId] = useState(ALL_SUBJECTS);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim().toLowerCase(), 250);

  const subjects = useMemo(() => {
    const byId = new Map<string, string>();
    for (const note of notes) {
      if (note.subject) byId.set(note.subject.id, note.subject.name);
    }
    return Array.from(byId, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [notes]);

  const visible = useMemo(
    () =>
      notes.filter(
        (note) =>
          (!subjectId || note.subject?.id === subjectId) &&
          (!debouncedSearch ||
            note.title.toLowerCase().includes(debouncedSearch) ||
            note.description.toLowerCase().includes(debouncedSearch))
      ),
    [notes, subjectId, debouncedSearch]
  );

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-gray-100 dark:bg-gray-900 animate-pulse" />
        ))}
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="text-center py-14 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
        <FolderOpen className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-700" />
        <p className="font-semibold text-gray-900 dark:text-gray-100">{emptyTitle}</p>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-xs mx-auto">{emptyHint}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search notes..."
          className="pl-9 h-11 rounded-xl bg-white dark:bg-gray-900"
        />
      </div>

      {subjects.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[{ id: ALL_SUBJECTS, name: "All" }, ...subjects].map((subject) => (
            <button
              key={subject.id || "all"}
              onClick={() => setSubjectId(subject.id)}
              className={cn(
                "px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors border",
                subjectId === subject.id
                  ? "bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white"
                  : "bg-white text-gray-600 border-gray-200 dark:bg-gray-900 dark:text-gray-400 dark:border-gray-800"
              )}
            >
              {subject.name}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <p className="text-center text-sm text-gray-500 dark:text-gray-400 py-8">
          No notes match your filters.
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              showTeacher={showTeacher}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
