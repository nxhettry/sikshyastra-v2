"use client";

import { useMemo, useState } from "react";
import { SearchSelect } from "@/components/SearchSelect";
import { TeacherTimetableView } from "@/components/TeacherTimetableView";
import { useTeachers } from "@/hooks/useTeachers";
import { useTeacherTimetable } from "@/hooks/useRoutine";

interface TeacherLite {
  id: string;
  fullname: string;
}

export function AdminTeacherTimetable() {
  const [teacherId, setTeacherId] = useState("");
  const { data: teachersData } = useTeachers();
  const { data: timetable, isLoading } = useTeacherTimetable(teacherId || undefined);

  const teacherOptions = useMemo(
    () =>
      (((teachersData as { users?: TeacherLite[] } | undefined)?.users) ?? []).map(
        (teacher) => ({ value: teacher.id, label: teacher.fullname }),
      ),
    [teachersData],
  );

  return (
    <div className="space-y-4">
      <div className="max-w-sm">
        <SearchSelect
          value={teacherId}
          onChange={(next) => setTeacherId(next)}
          options={teacherOptions}
          placeholder="Select a teacher…"
        />
      </div>

      {!teacherId ? (
        <p className="rounded-lg border border-dashed border-gray-200 py-12 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
          Pick a teacher to see their consolidated timetable, computed from every
          class routine they are assigned to.
        </p>
      ) : (
        <TeacherTimetableView timetable={timetable} isLoading={isLoading} />
      )}
    </div>
  );
}
