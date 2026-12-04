"use client";

import { useMemo, useState } from "react";
import { BookMarked, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HomeworkCard } from "@/components/pwa/HomeworkCard";
import { useMyHomeworks } from "@/hooks/useHomework";
import { format } from "date-fns";

type FilterMode = "all" | "active" | "overdue";

const filterLabel: Record<FilterMode, string> = {
  all: "All",
  active: "Active",
  overdue: "Overdue",
};

function SkeletonList() {
  return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-28 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
      ))}
    </div>
  );
}

export function StudentHomeworkList() {
  const [filter, setFilter] = useState<FilterMode>("all");
  const { data, isLoading } = useMyHomeworks();

  const today = format(new Date(), "yyyy-MM-dd");

  const homeworks = useMemo(() => {
    const list = (data?.homeworks ?? []) as Array<{
      _id: string;
      title: string;
      description?: string;
      subjectId?: { name?: string } | string;
      classLabel?: string;
      sectionLabel?: string;
      assignedDate?: string;
      dueDate?: string;
      attachments?: string[];
    }>;

    if (filter === "active") {
      return list.filter((h) => !h.dueDate || h.dueDate >= today);
    }
    if (filter === "overdue") {
      return list.filter((h) => h.dueDate && h.dueDate < today);
    }
    return list;
  }, [data, filter, today]);

  if (isLoading && !data) return <SkeletonList />;

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex gap-2">
        <Filter className="h-4 w-4 text-gray-500 dark:text-gray-400 self-center" />
        {(["all", "active", "overdue"] as FilterMode[]).map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            className="h-8 rounded-full text-xs"
            onClick={() => setFilter(f)}
          >
            {filterLabel[f]}
          </Button>
        ))}
      </div>

      {homeworks.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
          <BookMarked className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-700" />
          <p className="text-gray-500 dark:text-gray-400 font-medium">No homework found</p>
          {filter !== "all" && (
            <Button variant="ghost" size="sm" onClick={() => setFilter("all")} className="mt-2 text-xs">
              Show all
            </Button>
          )}
        </div>
      ) : (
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
                href={`/homework/${hw._id}`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
