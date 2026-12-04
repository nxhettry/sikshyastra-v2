"use client";

import { BottomNav } from "../_components/BottomNav";
import { PwaPageHeader } from "@/components/pwa/PwaPageHeader";
import { CourseProgressList } from "@/components/pwa/courses/CourseProgressList";
import { useMyCourseProgress } from "@/hooks/useCourseProgress";
import { useAuth } from "@/hooks/useAuth";

export default function CoursesPage() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const { data, isLoading, isError } = useMyCourseProgress(Boolean(user));

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      <PwaPageHeader
        title="Course Progress"
        subtitle={isStudent ? "Syllabus completion by subject" : "Subjects you teach"}
      />
      <main className="px-6">
        <CourseProgressList
          data={data}
          isLoading={isLoading || !user}
          isError={isError}
          groupByClass={!isStudent}
          emptyHint={
            isStudent
              ? "Your class has no subjects set up yet"
              : "You have no subjects assigned in any class routine"
          }
        />
      </main>
      <BottomNav userRole={user?.role} />
    </div>
  );
}
