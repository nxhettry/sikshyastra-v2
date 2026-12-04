"use client";

import { BookMarked } from "lucide-react";
import { HomeworkCard } from "@/components/pwa/HomeworkCard";
import { useChildHomework } from "@/hooks/useChildData";

type HomeworkEntry = {
  _id: string;
  title: string;
  description?: string;
  subjectId?: { name?: string } | string;
  classLabel?: string;
  sectionLabel?: string;
  assignedDate?: string;
  dueDate?: string;
  attachments?: string[];
};

function Skeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 bg-gray-100 dark:bg-gray-900 rounded-2xl" />
      ))}
    </div>
  );
}

export function HomeworkTab({ studentUserId }: { studentUserId: string }) {
  const { data, isLoading } = useChildHomework(studentUserId);
  const homeworks = (data?.homeworks ?? []) as HomeworkEntry[];

  if (isLoading) return <Skeleton />;

  if (homeworks.length === 0) {
    return (
      <div className="text-center py-14 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
        <BookMarked className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-700" />
        <p className="font-medium text-gray-500 dark:text-gray-400">No homework assigned</p>
        <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">Check back later for updates</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {homeworks.map((hw) => {
        const subjectLabel =
          typeof hw.subjectId === "object" && hw.subjectId !== null
            ? (hw.subjectId as { name?: string }).name
            : undefined;
        return (
          <HomeworkCard
            key={hw._id}
            title={hw.title}
            description={hw.description}
            subjectLabel={subjectLabel}
            classLabel={hw.classLabel}
            sectionLabel={hw.sectionLabel}
            assignedDate={hw.assignedDate}
            dueDate={hw.dueDate}
            attachments={hw.attachments}
          />
        );
      })}
    </div>
  );
}
