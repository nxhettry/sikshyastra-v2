import { useMemo } from "react";
import { useExamAssignments } from "@/hooks/useExam";
import { useTeachers } from "@/hooks/useTeachers";
import type { SearchSelectOption } from "@/components/SearchSelect";
import type { ExamAssignment, ResultEntryStatusValue } from "@/service/exam/api";

export type PairAssignment = ExamAssignment & { teacherName: string };

export const pairKey = (classSectionId: string, subjectId: string) =>
  `${classSectionId}|${subjectId}`;

export const ASSIGNMENT_STATUS: Record<
  ResultEntryStatusValue,
  { label: string; variant: "default" | "secondary" | "outline" }
> = {
  Draft: { label: "With teacher", variant: "outline" },
  PendingReview: { label: "Awaiting review", variant: "default" },
  Submitted: { label: "Approved", variant: "secondary" },
  Published: { label: "Published", variant: "secondary" },
  Locked: { label: "Locked", variant: "secondary" },
};

type TeacherRow = { id: string; fullname: string; role: string };

/** Result-entry assignments of one exam keyed by (class, subject), with teacher names. */
export function useMarksAssignments(examId: string) {
  const { data, refetch } = useExamAssignments(examId);
  const { data: teachersData } = useTeachers();

  const teachers = useMemo(
    () => ((teachersData as { users?: TeacherRow[] } | undefined)?.users ?? []),
    [teachersData],
  );

  const teacherOptions = useMemo<SearchSelectOption[]>(
    () =>
      teachers.map((t) => ({
        value: t.id,
        label: t.fullname,
        hint: t.role === "teacher" ? undefined : t.role,
      })),
    [teachers],
  );

  const byPair = useMemo(() => {
    const names = new Map(teachers.map((t) => [t.id, t.fullname]));
    const map: Record<string, PairAssignment> = {};
    (data?.items ?? []).forEach((assignment) => {
      map[pairKey(assignment.classSectionId, assignment.subjectId)] = {
        ...assignment,
        teacherName: names.get(assignment.teacherId) ?? "Unknown teacher",
      };
    });
    return map;
  }, [data, teachers]);

  return { byPair, teacherOptions, refetch };
}
