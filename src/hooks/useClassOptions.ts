import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { classApi } from "@/service/class/api";

type RawClass = {
  id?: string;
  _id?: string;
  name: string;
  parentClass?: string | { id?: string; _id?: string; name?: string } | null;
};

export type ClassOption = { value: string; label: string };

const rowId = (row: { id?: string; _id?: string }) => row.id ?? row._id ?? "";

const parentIdOf = (row: RawClass) =>
  typeof row.parentClass === "string" ? row.parentClass : row.parentClass ? rowId(row.parentClass) : "";

/**
 * Selectable classes as the flat rows students and exams reference: every
 * section, plus classes without sections. A class that has sections is
 * represented by those sections only.
 */
const toClassOptions = (classes: RawClass[]): ClassOption[] => {
  const byId = new Map(classes.map((row) => [rowId(row), row]));
  const parentsWithSections = new Set(classes.map(parentIdOf).filter(Boolean));

  return classes
    .filter((row) => !parentsWithSections.has(rowId(row)))
    .map((row) => {
      const parentId = parentIdOf(row);
      const parentName =
        typeof row.parentClass === "object" && row.parentClass?.name
          ? row.parentClass.name
          : byId.get(parentId)?.name;
      return {
        value: rowId(row),
        label: parentId ? `${parentName ?? "Class"} - ${row.name}` : row.name,
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
};

export const useClassOptions = (enabled = true) => {
  const query = useQuery({
    queryKey: ["class-options", "active"],
    queryFn: () => classApi.getAll({ isActive: true }) as Promise<{ classes: RawClass[] }>,
    enabled,
    staleTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const options = useMemo(() => toClassOptions(query.data?.classes ?? []), [query.data]);

  return { options, isLoading: query.isLoading };
};
