import { useMemo } from "react";
import { useCourses } from "./useCourses";
import { useClasses, type ClassResponse } from "./useClass";

export type YearOption = {
  /** Section id when the class has sections, otherwise the class id — the unique leaf key. */
  value: string;
  label: string;
  /** The main/parent class id (never a section id). */
  classId: string;
  sectionId: string | null;
  courseId: string | null;
  academicYear: string;
};

const getParentId = (parentClass: ClassResponse["parentClass"]) => {
  if (!parentClass) return null;
  return typeof parentClass === "string" ? parentClass : parentClass._id;
};

type UseYearOptionsArgs = {
  enabled?: boolean;
  /**
   * Also emit one option per class that has sections, representing "every
   * section at once" (value = classId, sectionId = null) — for filters that
   * legitimately want to scope by the whole class (e.g. print notices for
   * everyone in Year 2), not just a single section.
   */
  includeWholeClass?: boolean;
};

/**
 * Every currently pickable "year" (a leaf class or, when the class has
 * sections, each section) as a flat list — the single input that replaces
 * the old Academic Year / Batch / Class / Section cascade. Selecting one
 * leaf uniquely determines class + section; academic year comes from the
 * global year context, and batch (an admission-cohort concept, not a
 * placement concept) is never part of this.
 */
export function useYearOptions({ enabled = true, includeWholeClass = false }: UseYearOptionsArgs = {}) {
  const coursesQuery = useCourses();
  const classesQuery = useClasses({ isActive: true }, { enabled });

  const options = useMemo<YearOption[]>(() => {
    const classes = classesQuery.data?.classes ?? [];
    const courseTitleById = new Map(
      (coursesQuery.data ?? []).map((course) => [course.id, course.title]),
    );
    const courseIdByClassId = new Map(
      (coursesQuery.data ?? []).flatMap((course) =>
        course.classes.map((level) => [level.id, course.id] as const),
      ),
    );

    const sectionsByParent = new Map<string, ClassResponse[]>();
    for (const item of classes) {
      const parentId = getParentId(item.parentClass);
      if (!parentId) continue;
      const list = sectionsByParent.get(parentId) ?? [];
      list.push(item);
      sectionsByParent.set(parentId, list);
    }

    const mainClasses = classes.filter((item) => !getParentId(item.parentClass));

    const result: YearOption[] = [];
    for (const mainClass of mainClasses) {
      const courseId = courseIdByClassId.get(mainClass._id) ?? null;
      const courseTitle = courseId ? courseTitleById.get(courseId) : undefined;
      const sections = sectionsByParent.get(mainClass._id) ?? [];

      if (sections.length === 0) {
        result.push({
          value: mainClass._id,
          label: [courseTitle, mainClass.name].filter(Boolean).join(" · "),
          classId: mainClass._id,
          sectionId: null,
          courseId,
          academicYear: mainClass.academicYear,
        });
        continue;
      }

      if (includeWholeClass) {
        result.push({
          value: mainClass._id,
          label: `${[courseTitle, mainClass.name].filter(Boolean).join(" · ")} (All Sections)`,
          classId: mainClass._id,
          sectionId: null,
          courseId,
          academicYear: mainClass.academicYear,
        });
      }

      for (const section of sections) {
        result.push({
          value: section._id,
          label: [courseTitle, mainClass.name, section.name].filter(Boolean).join(" · "),
          classId: mainClass._id,
          sectionId: section._id,
          courseId,
          academicYear: mainClass.academicYear,
        });
      }
    }

    return result;
  }, [classesQuery.data, coursesQuery.data, includeWholeClass]);

  const optionsByValue = useMemo(
    () => new Map(options.map((option) => [option.value, option])),
    [options],
  );

  return {
    options,
    optionsByValue,
    isLoading: coursesQuery.isLoading || classesQuery.isLoading,
  };
}
