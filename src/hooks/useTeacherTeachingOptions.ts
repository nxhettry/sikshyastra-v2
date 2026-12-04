"use client";

import { useMemo } from "react";
import { isDuplicateSection } from "@/lib/class-label";
import { useMySchedules } from "@/hooks/useSchedule";

export interface TeachingOption {
  /** Stable key combining class, section and subject — used as the select value. */
  key: string;
  classId: string;
  classLabel: string;
  sectionId?: string;
  sectionLabel?: string;
  subjectId: string;
  subjectLabel: string;
  /** Human-friendly label, e.g. "Grade 8 (A) • Mathematics". */
  label: string;
}

interface PopulatedRef {
  _id: string;
  name?: string;
  grade?: string;
}

interface Period {
  classId?: PopulatedRef | string;
  subjectId?: PopulatedRef | string;
  sectionId?: PopulatedRef | string;
  isBreak?: boolean;
}

interface DailySchedule {
  periods?: Period[];
}

interface Schedule {
  isActive?: boolean;
  weeklySchedule?: DailySchedule[];
}

const resolveRef = (
  value: PopulatedRef | string | undefined
): PopulatedRef | undefined => {
  if (!value) return undefined;
  return typeof value === "object" ? value : { _id: value };
};

/**
 * Returns the distinct class(+section)+subject combinations the signed-in
 * teacher is scheduled to teach. Backs the homework assignment form so a teacher
 * can only assign work to grades/classes they are actually scheduled under.
 */
export function useTeacherTeachingOptions() {
  const { data, isLoading } = useMySchedules({ isActive: true });

  const options = useMemo<TeachingOption[]>(() => {
    const schedules = (data?.schedules as Schedule[] | undefined) ?? [];
    const byKey = new Map<string, TeachingOption>();

    for (const schedule of schedules) {
      if (schedule.isActive === false) continue;

      for (const day of schedule.weeklySchedule ?? []) {
        for (const period of day.periods ?? []) {
          if (period.isBreak) continue;

          const classRef = resolveRef(period.classId);
          const subjectRef = resolveRef(period.subjectId);
          if (!classRef?._id || !subjectRef?._id) continue;

          const sectionRef = resolveRef(period.sectionId);
          const key = `${classRef._id}-${sectionRef?._id ?? ""}-${subjectRef._id}`;
          if (byKey.has(key)) continue;

          const classLabel =
            classRef.name ||
            (classRef.grade ? `Grade ${classRef.grade}` : "Class");
          const sectionLabel = sectionRef?.name;
          const subjectLabel = subjectRef.name || "Subject";

          byKey.set(key, {
            key,
            classId: classRef._id,
            classLabel,
            sectionId: sectionRef?._id,
            sectionLabel,
            subjectId: subjectRef._id,
            subjectLabel,
            label: `${classLabel}${sectionLabel && !isDuplicateSection(classLabel, sectionLabel) ? ` (${sectionLabel})` : ""} • ${subjectLabel}`,
          });
        }
      }
    }

    return Array.from(byKey.values()).sort((a, b) =>
      a.label.localeCompare(b.label)
    );
  }, [data]);

  return { options, isLoading };
}
