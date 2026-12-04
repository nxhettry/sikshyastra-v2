"use client";

import { CourseProgressList } from "@/components/pwa/courses/CourseProgressList";
import { useChildCourseProgress } from "@/hooks/useCourseProgress";

export function CoursesTab({ studentUserId }: { studentUserId: string }) {
  const { data, isLoading, isError } = useChildCourseProgress(studentUserId);

  return (
    <CourseProgressList
      data={data}
      isLoading={isLoading}
      isError={isError}
      emptyHint="No subjects are set up for this class yet"
    />
  );
}
