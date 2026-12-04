import { useMemo } from "react";
import type { ChipTabOption } from "@/components/pwa/ChipTabs";
import { usePermission } from "@/hooks/usePermission";

export type ScheduleTab = "mine" | "classes" | "exams";
export type ScheduleViewerKind = "staff" | "student" | "parent";

const GUARDIAN_ROLES = new Set(["parent", "guardian"]);

/** Which schedule tabs and pickers the signed-in user gets. */
export function useScheduleViewer() {
  const { user, has, hasAll } = usePermission();

  return useMemo(() => {
    const role = user?.role;
    const kind: ScheduleViewerKind | null = !role
      ? null
      : role === "student"
        ? "student"
        : GUARDIAN_ROLES.has(role)
          ? "parent"
          : "staff";

    const canViewAllClasses = has("schedule:view_classes") || has("schedule:view");
    const canViewOtherTeachers = hasAll(["schedule:view", "users:manage"]);

    const tabs: ChipTabOption<ScheduleTab>[] =
      kind === "staff"
        ? [
            { value: "mine", label: "My Timetable" },
            ...(canViewAllClasses
              ? [
                  { value: "classes" as const, label: "Class Routines" },
                  { value: "exams" as const, label: "Exam Routines" },
                ]
              : []),
          ]
        : [
            { value: "classes", label: "Class Routine" },
            { value: "exams", label: "Exam Routine" },
          ];

    return { user, kind, tabs, canViewOtherTeachers };
  }, [user, has, hasAll]);
}
