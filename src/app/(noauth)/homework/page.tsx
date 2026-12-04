"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookMarked,
  CalendarClock,
  Paperclip,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useMyHomeworks, useDeleteHomework } from "@/hooks/useHomework";
import type { HomeworkResponse } from "@/hooks/useHomework";
import { BottomNav } from "../_components/BottomNav";
import { isDuplicateSection } from "@/lib/class-label";
import { HomeworkFormSheet } from "./_components/HomeworkFormSheet";
import { StudentHomeworkList } from "./_components/StudentHomeworkList";
import { bsSuffix } from "@/lib/bs-format";

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  return (
    new Date(value).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }) + bsSuffix(value)
  );
};

const subjectName = (homework: HomeworkResponse) =>
  typeof homework.subjectId === "object"
    ? homework.subjectId?.name || "Subject"
    : "Subject";

function TeacherHomeworkView() {
  const router = useRouter();
  const { user } = useAuth();
  const { data, isLoading } = useMyHomeworks();
  const deleteHomework = useDeleteHomework();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<HomeworkResponse | null>(null);

  const homeworks = data?.homeworks ?? [];

  const openCreate = () => { setEditing(null); setSheetOpen(true); };
  const openEdit = (homework: HomeworkResponse) => { setEditing(homework); setSheetOpen(true); };
  const handleDelete = (homework: HomeworkResponse) => {
    const confirmed = window.confirm(`Delete "${homework.title}"? This cannot be undone.`);
    if (!confirmed) return;
    deleteHomework.mutate(homework._id);
  };

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 font-sans pb-28">
      <header className="px-6 pt-12 pb-6 flex items-center gap-3">
        <button
          onClick={() => router.push("/")}
          className="h-10 w-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center"
        >
          <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Homework</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Assign and manage work for your classes</p>
        </div>
        <Button
          size="icon"
          onClick={openCreate}
          className="h-11 w-11 rounded-xl bg-black dark:bg-white text-white dark:text-black"
        >
          <Plus className="h-5 w-5" />
        </Button>
      </header>

      <main className="px-6 space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-gray-100 dark:bg-gray-900 animate-pulse" />
            ))}
          </div>
        ) : homeworks.length === 0 ? (
          <Card className="rounded-2xl border-gray-200 dark:border-gray-800">
            <CardContent className="py-16 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                <BookMarked className="h-10 w-10 text-gray-400 dark:text-gray-600" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">No homework yet</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm max-w-xs mx-auto mb-5">
                Assign work to any class you are scheduled to teach.
              </p>
              <Button onClick={openCreate} className="gap-2">
                <Plus className="h-4 w-4" /> Assign Homework
              </Button>
            </CardContent>
          </Card>
        ) : (
          homeworks.map((homework) => (
            <Card key={homework._id} className="rounded-2xl border-gray-200 dark:border-gray-800 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100 truncate">{homework.title}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                      {homework.classLabel}{homework.sectionLabel && !isDuplicateSection(homework.classLabel, homework.sectionLabel) ? ` (${homework.sectionLabel})` : ""} • {subjectName(homework)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(homework)}
                      className="h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-800 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(homework)}
                      className="h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-800 flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {homework.description && (
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 line-clamp-2">{homework.description}</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-gray-800 px-2.5 py-1 text-gray-600 dark:text-gray-300">
                    <CalendarClock className="h-3.5 w-3.5" />
                    Assigned {formatDate(homework.assignedDate)}
                  </span>
                  {homework.dueDate && (
                    <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-300">
                      Due {formatDate(homework.dueDate)}
                    </Badge>
                  )}
                  {homework.attachments.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-gray-800 px-2.5 py-1 text-gray-600 dark:text-gray-300">
                      <Paperclip className="h-3.5 w-3.5" />
                      {homework.attachments.length}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </main>

      <BottomNav userRole={user?.role} />

      <HomeworkFormSheet open={sheetOpen} onOpenChange={setSheetOpen} homeworkToEdit={editing} />
    </div>
  );
}

export default function HomeworkPage() {
  const { user } = useAuth();
  const router = useRouter();

  const isStudentOrParent = user?.role === "student" || user?.role === "parent";

  if (!isStudentOrParent) return <TeacherHomeworkView />;

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      <header className="px-6 pt-12 pb-6 flex items-center gap-3">
        <button
          onClick={() => router.push("/")}
          className="h-10 w-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center"
        >
          <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Homework</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Assigned to your class</p>
        </div>
      </header>
      <main className="px-6">
        <StudentHomeworkList />
      </main>
      <BottomNav userRole={user?.role} />
    </div>
  );
}
