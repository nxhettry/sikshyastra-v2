"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useClassNotes, useDeleteClassNote } from "@/hooks/useClassNotes";
import type { ClassNote } from "@/service/class-note/api";
import { BottomNav } from "../_components/BottomNav";
import { NoteFormSheet } from "./_components/NoteFormSheet";
import { NotesList } from "./_components/NotesList";

const LEARNER_ROLES = new Set(["student", "parent", "guardian"]);

function PageHeader({ subtitle, action }: { subtitle: string; action?: React.ReactNode }) {
  const router = useRouter();
  return (
    <header className="px-6 pt-12 pb-6 flex items-center gap-3">
      <button
        onClick={() => router.push("/")}
        aria-label="Back to home"
        className="h-10 w-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center"
      >
        <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
      </button>
      <div className="flex-1">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Study Notes</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
      </div>
      {action}
    </header>
  );
}

function TeacherNotesView() {
  const { data, isLoading } = useClassNotes();
  const deleteNote = useDeleteClassNote();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<ClassNote | null>(null);

  const openCreate = useCallback(() => {
    setEditing(null);
    setSheetOpen(true);
  }, []);

  const openEdit = useCallback((note: ClassNote) => {
    setEditing(note);
    setSheetOpen(true);
  }, []);

  const { mutate: removeNote } = deleteNote;
  const handleDelete = useCallback(
    (note: ClassNote) => {
      if (window.confirm(`Delete "${note.title}"? Students will no longer see it.`)) {
        removeNote(note.id);
      }
    },
    [removeNote]
  );

  return (
    <>
      <PageHeader
        subtitle="Share slides, documents and images with your classes"
        action={
          <Button
            size="icon"
            onClick={openCreate}
            aria-label="Share notes"
            className="h-11 w-11 rounded-xl bg-black dark:bg-white text-white dark:text-black"
          >
            <Plus className="h-5 w-5" />
          </Button>
        }
      />
      <main className="px-6">
        <NotesList
          notes={data?.notes ?? []}
          isLoading={isLoading}
          emptyTitle="No notes shared yet"
          emptyHint="Tap + to upload notes for any class you are scheduled to teach."
          onEdit={openEdit}
          onDelete={handleDelete}
        />
      </main>
      <NoteFormSheet open={sheetOpen} onOpenChange={setSheetOpen} noteToEdit={editing} />
    </>
  );
}

function LearnerNotesView({ isParent }: { isParent: boolean }) {
  const { data, isLoading } = useClassNotes();
  return (
    <>
      <PageHeader subtitle={isParent ? "Notes shared with your children's classes" : "Notes shared by your teachers"} />
      <main className="px-6">
        <NotesList
          notes={data?.notes ?? []}
          isLoading={isLoading}
          emptyTitle="No notes yet"
          emptyHint="Notes your teachers upload for the class will appear here."
          showTeacher
        />
      </main>
    </>
  );
}

export default function NotesPage() {
  const { user } = useAuth();
  const role = user?.role ?? "";
  const isLearner = LEARNER_ROLES.has(role);

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 font-sans pb-28">
      {!user ? (
        <div className="px-6 pt-12 space-y-3">
          <div className="h-10 w-48 rounded-xl bg-gray-100 dark:bg-gray-900 animate-pulse" />
          <div className="h-28 rounded-2xl bg-gray-100 dark:bg-gray-900 animate-pulse" />
        </div>
      ) : isLearner ? (
        <LearnerNotesView isParent={role !== "student"} />
      ) : (
        <TeacherNotesView />
      )}
      <BottomNav userRole={user?.role} />
    </div>
  );
}
