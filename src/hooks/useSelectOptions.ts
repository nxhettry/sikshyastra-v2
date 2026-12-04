import { useMemo } from "react";
import { useClasses } from "./useClass";
import { useTeachers } from "./useTeachers";

export interface ClassOption {
  id: string;
  /** "Grade (Section)" for sections, the class name otherwise. */
  label: string;
  parentId: string | null;
}

export interface NamedOption {
  id: string;
  name: string;
}

const refId = (value: unknown): string | undefined =>
  value && typeof value === "object"
    ? (value as { _id?: string; id?: string })._id ?? (value as { id?: string }).id
    : (value as string | undefined);

/** Every class and section, labelled and sorted, for pickers and filters. */
export const useClassOptions = () => {
  const query = useClasses();
  const options = useMemo<ClassOption[]>(
    () =>
      (query.data?.classes ?? [])
        .map((c) => {
          const parent = typeof c.parentClass === "object" && c.parentClass ? c.parentClass.name : null;
          return {
            id: c._id,
            parentId: refId(c.parentClass) ?? null,
            label: parent && !c.name.includes(parent) ? `${parent} (${c.name})` : c.name || c.grade,
          };
        })
        .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })),
    [query.data],
  );
  const labelById = useMemo(() => new Map(options.map((option) => [option.id, option.label])), [options]);
  return { options, labelById, isLoading: query.isLoading };
};

/** Active teachers, sorted by name. */
export const useTeacherOptions = () => {
  const query = useTeachers();
  const options = useMemo<NamedOption[]>(
    () =>
      ((query.data as { users?: { id?: string; _id?: string; fullname: string }[] } | undefined)?.users ?? [])
        .map((t) => ({ id: t.id || t._id || "", name: t.fullname }))
        .filter((t) => t.id)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [query.data],
  );
  return { options, isLoading: query.isLoading };
};
