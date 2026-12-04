"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClassRoutineView } from "@/app/admin/_components/routine/ClassRoutineView";
import { AdminTeacherTimetable } from "@/app/admin/_components/routine/AdminTeacherTimetable";

/**
 * Schedules are authored class-wise in the routine grid. A teacher's timetable
 * is derived from those class routines (never authored per teacher), so the
 * second tab is a read-only, printable view rather than an editor.
 */
export function ScheduleAndRoutineView() {
  return (
    <Tabs defaultValue="routine" className="space-y-4">
      <TabsList>
        <TabsTrigger value="routine">Class Routine</TabsTrigger>
        <TabsTrigger value="teacher">Teacher Timetables</TabsTrigger>
      </TabsList>
      <TabsContent value="routine">
        <ClassRoutineView />
      </TabsContent>
      <TabsContent value="teacher">
        <AdminTeacherTimetable />
      </TabsContent>
    </Tabs>
  );
}
