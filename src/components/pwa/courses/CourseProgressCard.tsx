"use client";

import { memo, useCallback, useState } from "react";
import { CheckCircle2, ChevronDown, Circle, CircleDashed } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { CourseProgress, TopicStatus } from "@/service/course-progress/types";

const TOPIC_ICON: Record<TopicStatus, { icon: typeof Circle; className: string; label: string }> = {
  COMPLETE: { icon: CheckCircle2, className: "text-green-600 dark:text-green-400", label: "Completed" },
  IN_PROGRESS: { icon: CircleDashed, className: "text-amber-500 dark:text-amber-400", label: "In progress" },
  PENDING: { icon: Circle, className: "text-gray-300 dark:text-gray-700", label: "Not started" },
};

interface CourseProgressCardProps {
  course: CourseProgress;
  showClassLabel?: boolean;
}

export const CourseProgressCard = memo(function CourseProgressCard({ course, showClassLabel }: CourseProgressCardProps) {
  const [expanded, setExpanded] = useState(false);
  const toggle = useCallback(() => setExpanded((open) => !open), []);
  const canExpand = course.units.length > 0;

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl">
      <button
        type="button"
        onClick={toggle}
        disabled={!canExpand}
        aria-expanded={expanded}
        className="w-full text-left p-4 space-y-3"
      >
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">{course.subjectName}</p>
              {course.subjectCode && (
                <span className="shrink-0 px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-[10px] font-medium text-blue-600 dark:text-blue-400">
                  {course.subjectCode}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
              {showClassLabel && course.classLabel ? `${course.classLabel} • ` : ""}
              {course.hasSyllabus
                ? `${course.completed}/${course.total} topics completed`
                : "Syllabus not added yet"}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-lg font-bold text-gray-900 dark:text-gray-100">{course.percent}%</span>
            {canExpand && (
              <ChevronDown
                className={cn("h-4 w-4 text-gray-400 transition-transform", expanded && "rotate-180")}
              />
            )}
          </div>
        </div>
        <Progress value={course.percent} />
        <div className="flex gap-4 text-xs text-gray-500">{(["THEORY","PRACTICAL"] as const).map(section => {
          const units=course.units.filter(u=>(u.section||"THEORY")===section);
          if(!units.length)return null;
          return <span key={section}>{section==="THEORY"?"Theory":"Practical"}: {units.reduce((n,u)=>n+u.completed,0)}/{units.reduce((n,u)=>n+u.total,0)}</span>;
        })}</div>
        {course.inProgress > 0 && (
          <p className="text-[10px] text-amber-600 dark:text-amber-400">{course.inProgress} in progress</p>
        )}
      </button>

      {expanded && (
        <div className="border-t border-gray-100 dark:border-gray-800 px-4 py-3 space-y-4">
          {course.units.map((unit) => (
            <div key={unit.id}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">{unit.section === "PRACTICAL" ? "Practical" : "Theory"} / {unit.label}</p>
                <p className="text-[10px] text-gray-400">
                  {unit.completed}/{unit.total}
                </p>
              </div>
              <ul className="space-y-1.5">
                {unit.topics.map((topic) => {
                  const meta = TOPIC_ICON[topic.status];
                  const Icon = meta.icon;
                  return (
                    <li key={topic.id} className="flex items-start gap-2">
                      <Icon className={cn("h-4 w-4 mt-0.5 shrink-0", meta.className)} aria-label={meta.label} />
                      <span
                        className={cn(
                          "text-sm",
                          topic.status === "COMPLETE"
                            ? "text-gray-500 dark:text-gray-400"
                            : "text-gray-800 dark:text-gray-200"
                        )}
                      >
                        {topic.subunitLabel && <span className="block text-xs font-medium">{topic.subunitLabel}</span>}{topic.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});
