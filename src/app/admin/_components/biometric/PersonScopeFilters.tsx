"use client";

import { memo, useCallback, useMemo } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useClasses } from "@/hooks/useClass";
import { useDepartments } from "@/hooks/useDepartments";
import { useFeatures } from "@/hooks/useFeatures";
import type { PersonType } from "@/service/attendance-device/api";

const ALL = "__all__";

export interface PersonScopeValue {
  type?: PersonType;
  classId?: string;
  sectionId?: string;
  departmentId?: string;
}

interface PersonScopeFiltersProps {
  value: PersonScopeValue;
  onChange: (next: PersonScopeValue) => void;
  /** Show the Students/Staff/All selector. */
  showType?: boolean;
  allowAllTypes?: boolean;
}

const parentId = (parent: unknown) =>
  typeof parent === "string" ? parent : (parent as { _id?: string } | null | undefined)?._id ?? "";

/** Students → class and section; staff → department. */
export const PersonScopeFilters = memo(function PersonScopeFilters({
  value,
  onChange,
  showType = true,
  allowAllTypes = false,
}: PersonScopeFiltersProps) {
  const { has: hasFeature } = useFeatures();
  const departmentsEnabled = hasFeature("staff_departments");
  const isStudent = value.type === "student";
  const isStaff = value.type === "staff";

  const { data: classesData } = useClasses({ isActive: true }, { enabled: isStudent });
  const { data: departments } = useDepartments({ status: "active" }, { enabled: isStaff && departmentsEnabled });

  const { classes, sectionsByClass } = useMemo(() => {
    const rows = classesData?.classes ?? [];
    const sections = new Map<string, { id: string; name: string }[]>();
    for (const row of rows) {
      const parent = parentId(row.parentClass);
      if (parent) sections.set(parent, [...(sections.get(parent) ?? []), { id: row._id, name: row.name }]);
    }
    return {
      classes: rows
        .filter((row) => !parentId(row.parentClass))
        .map((row) => ({ id: row._id, name: row.name }))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
      sectionsByClass: sections,
    };
  }, [classesData]);

  const sections = value.classId ? sectionsByClass.get(value.classId) ?? [] : [];

  const setType = useCallback(
    (next: string) => onChange({ type: next === ALL ? undefined : (next as PersonType) }),
    [onChange]
  );

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      {showType && (
        <Select value={value.type ?? ALL} onValueChange={setType}>
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {allowAllTypes && <SelectItem value={ALL}>Everyone</SelectItem>}
            <SelectItem value="student">Students</SelectItem>
            <SelectItem value="staff">Staff</SelectItem>
          </SelectContent>
        </Select>
      )}

      {isStudent && (
        <Select
          value={value.classId ?? ALL}
          onValueChange={(next) => onChange({ type: "student", classId: next === ALL ? undefined : next })}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="All classes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All classes</SelectItem>
            {classes.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {isStudent && sections.length > 0 && (
        <Select
          value={value.sectionId ?? ALL}
          onValueChange={(next) => onChange({ ...value, sectionId: next === ALL ? undefined : next })}
        >
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="All sections" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All sections</SelectItem>
            {sections.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {isStaff && departmentsEnabled && (
        <Select
          value={value.departmentId ?? ALL}
          onValueChange={(next) => onChange({ type: "staff", departmentId: next === ALL ? undefined : next })}
        >
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="All departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All departments</SelectItem>
            {departments?.map((department) => (
              <SelectItem key={department.id} value={department.id}>
                {department.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
});

/** Reads a person scope from URL params. */
export const scopeFromUrl = (get: (key: string) => string, defaultType?: PersonType): PersonScopeValue => ({
  type: (get("type") as PersonType) || defaultType,
  classId: get("classId") || undefined,
  sectionId: get("sectionId") || undefined,
  departmentId: get("departmentId") || undefined,
});

export const scopeToUrl = (scope: PersonScopeValue) => ({
  type: scope.type,
  classId: scope.classId,
  sectionId: scope.sectionId,
  departmentId: scope.departmentId,
});
