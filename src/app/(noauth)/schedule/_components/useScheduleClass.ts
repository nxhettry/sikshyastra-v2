import { useMemo, useState } from "react";
import type { ChipTabOption } from "@/components/pwa/ChipTabs";
import { useClassOptions } from "@/hooks/useClassOptions";
import { useLinkedStudents } from "@/hooks/useLinkedStudents";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import type { ScheduleViewerKind } from "./useScheduleViewer";

// Students/guardians reference the flat class row: the section when there is one.
const classRowOf = (profile?: { classId: string | null; sectionId: string | null } | null) =>
  profile?.sectionId ?? profile?.classId ?? undefined;

/**
 * The class whose routines the Schedule tabs show: staff pick any class,
 * students see their own, parents pick among their children.
 */
export function useScheduleClass(kind: ScheduleViewerKind | null, needsClass: boolean) {
  const isStaff = kind === "staff";
  const isParent = kind === "parent";

  const { options: classOptions, isLoading: classesLoading } = useClassOptions(isStaff && needsClass);
  const [pickedClassId, setPickedClassId] = useState("");

  const { data: profile, isLoading: profileLoading } = useStudentProfile(kind === "student");

  const { data: children, isLoading: childrenLoading } = useLinkedStudents(isParent);
  const [pickedChildId, setPickedChildId] = useState("");

  const childOptions = useMemo<ChipTabOption<string>[]>(
    () =>
      (children ?? []).map((child) => ({
        value: child.studentUserId,
        label: child.fullname.split(" ")[0] || child.fullname,
      })),
    [children]
  );

  const activeChild = useMemo(
    () => children?.find((c) => c.studentUserId === pickedChildId) ?? children?.[0],
    [children, pickedChildId]
  );

  const classId = isStaff
    ? pickedClassId || classOptions[0]?.value
    : isParent
      ? classRowOf(activeChild)
      : classRowOf(profile);

  return {
    classId,
    // Students are scoped server-side; everyone else names the class.
    examClassId: kind === "student" ? undefined : classId,
    isLoading: isStaff ? classesLoading : isParent ? childrenLoading : profileLoading,
    classPicker: isStaff ? { options: classOptions, value: classId ?? "", onChange: setPickedClassId } : null,
    childPicker:
      isParent && childOptions.length > 1
        ? { options: childOptions, value: activeChild?.studentUserId ?? "", onChange: setPickedChildId }
        : null,
  };
}
