"use client";

import { useMemo, useState } from "react";
import { BookOpenCheck } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { CourseProgressResult } from "@/service/course-progress/types";
import { ChipTabs, type ChipTabOption } from "../ChipTabs";
import { CourseProgressCard } from "./CourseProgressCard";

const ALL = "__all__";

interface CourseProgressListProps {
  data?: CourseProgressResult;
  isLoading: boolean;
  isError?: boolean;
  // Teachers span several classes, so they get a class filter and per-card labels.
  groupByClass?: boolean;
  emptyHint?: string;
}

function CourseProgressSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="h-24 bg-gray-100 dark:bg-gray-900 rounded-2xl" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-24 bg-gray-100 dark:bg-gray-900 rounded-2xl" />
      ))}
    </div>
  );
}

function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
      <BookOpenCheck className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-700" />
      <p className="text-gray-500 dark:text-gray-400 font-medium">{title}</p>
      {hint && <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">{hint}</p>}
    </div>
  );
}

export function CourseProgressList({ data, isLoading, isError, groupByClass, emptyHint }: CourseProgressListProps) {
  const [classFilter, setClassFilter] = useState(ALL);
  const courses = data?.courses;

  const classOptions = useMemo<ChipTabOption<string>[]>(() => {
    if (!groupByClass || !courses) return [];
    const labels = Array.from(new Set(courses.map((c) => c.classLabel)));
    return [{ value: ALL, label: "All" }, ...labels.map((label) => ({ value: label, label }))];
  }, [courses, groupByClass]);

  const visible = useMemo(
    () => (classFilter === ALL ? courses ?? [] : (courses ?? []).filter((c) => c.classLabel === classFilter)),
    [courses, classFilter]
  );

  const summary = useMemo(() => {
    const totals = visible.reduce(
      (acc, c) => ({ done: acc.done + c.completed, all: acc.all + c.total }),
      { done: 0, all: 0 }
    );
    return {
      ...totals,
      percent: totals.all > 0 ? Math.round((totals.done / totals.all) * 100) : 0,
    };
  }, [visible]);

  if (isLoading && !data) return <CourseProgressSkeleton />;
  if (isError) return <EmptyState title="Course progress is unavailable" hint="Please try again later" />;
  if (!courses || courses.length === 0) return <EmptyState title="No courses found" hint={emptyHint} />;

  return (
    <div className="space-y-4">
      <div className="bg-black dark:bg-white rounded-2xl p-4 space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-white/70 dark:text-black/60">Overall completion</p>
            <p className="text-3xl font-bold text-white dark:text-black">{summary.percent}%</p>
          </div>
          <p className="text-xs text-white/70 dark:text-black/60">
            {summary.done}/{summary.all} topics • {visible.length} subject{visible.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Progress value={summary.percent} className="bg-white/20 dark:bg-black/10" />
      </div>

      {classOptions.length > 2 && (
        <ChipTabs options={classOptions} value={classFilter} onChange={setClassFilter} />
      )}

      <div className="space-y-3">
        {visible.map((course) => (
          <CourseProgressCard key={course.key} course={course} showClassLabel={groupByClass} />
        ))}
      </div>
    </div>
  );
}
