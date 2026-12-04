"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { SearchSelect, type SearchSelectOption } from "@/components/SearchSelect";
import { TeacherTimetableView } from "@/components/TeacherTimetableView";
import { useMyTimetable, useTeacherTimetable } from "@/hooks/useRoutine";
import { useTeachers } from "@/hooks/useTeachers";

const SELF = "me";

type TeacherRow = { id: string; fullname: string };

interface MyTimetableTabProps {
  /** Principal/admin may look up any teacher's timetable. */
  canViewOthers: boolean;
  selfName?: string;
}

export const MyTimetableTab = memo(function MyTimetableTab({ canViewOthers, selfName }: MyTimetableTabProps) {
  const [teacherId, setTeacherId] = useState(SELF);
  const viewingOther = teacherId !== SELF;

  const mine = useMyTimetable(!viewingOther);
  const other = useTeacherTimetable(viewingOther ? teacherId : undefined);
  const active = viewingOther ? other : mine;

  const { data: teachersData } = useTeachers(canViewOthers);
  const options = useMemo<SearchSelectOption[]>(
    () => [
      { value: SELF, label: "My timetable" },
      ...((teachersData as { users?: TeacherRow[] } | undefined)?.users ?? []).map((t) => ({
        value: t.id,
        label: t.fullname,
      })),
    ],
    [teachersData]
  );

  const handleTeacherChange = useCallback((next: string) => setTeacherId(next || SELF), []);

  return (
    <div className="space-y-4">
      {canViewOthers && (
        <SearchSelect
          value={teacherId}
          onChange={handleTeacherChange}
          options={options}
          placeholder="Choose a teacher"
          ariaLabel="Teacher"
        />
      )}
      <TeacherTimetableView
        timetable={active.data}
        isLoading={active.isLoading}
        title={`${active.data?.teacherName || selfName || "My"} — Weekly Timetable`}
      />
    </div>
  );
});
