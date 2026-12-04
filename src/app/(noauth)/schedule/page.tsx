"use client";

import { useState } from "react";
import { School } from "lucide-react";
import { ChipTabs } from "@/components/pwa/ChipTabs";
import { PwaPageHeader } from "@/components/pwa/PwaPageHeader";
import { SearchSelect } from "@/components/SearchSelect";
import { useClassTimetable } from "@/hooks/useSchedule";
import { BottomNav } from "../_components/BottomNav";
import { ClassDayView } from "./_components/ClassDayView";
import { ExamRoutineTab } from "./_components/ExamRoutineTab";
import { MyTimetableTab } from "./_components/MyTimetableTab";
import { EmptyState, ListSkeleton } from "./_components/ScheduleStates";
import { useScheduleClass } from "./_components/useScheduleClass";
import { useScheduleViewer, type ScheduleTab } from "./_components/useScheduleViewer";

const SUBTITLES: Record<ScheduleTab, string> = {
  mine: "Across every class you teach",
  classes: "Weekly class timetable",
  exams: "Exam dates and subjects",
};

export default function SchedulePage() {
  const { user, kind, tabs, canViewOtherTeachers } = useScheduleViewer();
  const [selectedTab, setSelectedTab] = useState<ScheduleTab>();
  const tab = selectedTab && tabs.some((t) => t.value === selectedTab) ? selectedTab : tabs[0]?.value;

  const needsClass = tab === "classes" || tab === "exams";
  const { classId, examClassId, isLoading: classLoading, classPicker, childPicker } = useScheduleClass(
    kind,
    needsClass
  );
  const { data: timetable, isLoading: timetableLoading } = useClassTimetable(
    tab === "classes" ? classId : undefined
  );

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      <PwaPageHeader title="Schedule" subtitle={tab ? SUBTITLES[tab] : undefined} />

      <main className="px-6 space-y-4">
        {tabs.length > 1 && tab && <ChipTabs options={tabs} value={tab} onChange={setSelectedTab} />}

        {needsClass && childPicker && (
          <ChipTabs options={childPicker.options} value={childPicker.value} onChange={childPicker.onChange} />
        )}
        {needsClass && classPicker && (
          <SearchSelect
            value={classPicker.value}
            onChange={classPicker.onChange}
            options={classPicker.options}
            placeholder="Choose a class"
            ariaLabel="Class"
          />
        )}

        {!kind ? (
          <ListSkeleton />
        ) : tab === "mine" ? (
          <MyTimetableTab canViewOthers={canViewOtherTeachers} selfName={user?.fullname} />
        ) : classLoading ? (
          <ListSkeleton />
        ) : !classId ? (
          <EmptyState
            icon={School}
            title="No class found"
            hint={kind === "staff" ? "No active classes are set up yet" : "You aren't placed in a class yet"}
          />
        ) : tab === "classes" ? (
          <ClassDayView timetable={timetable} isLoading={timetableLoading && !timetable} />
        ) : (
          <ExamRoutineTab classSectionId={examClassId} />
        )}
      </main>

      <BottomNav userRole={user?.role} />
    </div>
  );
}
