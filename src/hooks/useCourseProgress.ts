import { useQuery } from "@tanstack/react-query";
import { courseProgressApi } from "@/service/course-progress/api";
import { studentPwaApi } from "@/service/student-pwa/api";
import type { CourseProgressResult } from "@/service/course-progress/types";

// Topic status moves only when a logbook entry is submitted, so a short
// stale window is enough to pick up a teacher's class from earlier today.
const COURSE_PROGRESS_STALE_TIME = 5 * 60 * 1000;

export const useMyCourseProgress = (enabled = true) =>
  useQuery<CourseProgressResult>({
    queryKey: ["courseProgress", "me"],
    queryFn: () => courseProgressApi.getMine(),
    staleTime: COURSE_PROGRESS_STALE_TIME,
    refetchOnWindowFocus: true,
    enabled,
  });

export const useChildCourseProgress = (studentUserId: string) =>
  useQuery<CourseProgressResult>({
    queryKey: ["courseProgress", "child", studentUserId],
    queryFn: () => studentPwaApi.getChildCourses(studentUserId),
    staleTime: COURSE_PROGRESS_STALE_TIME,
    refetchOnWindowFocus: true,
    enabled: Boolean(studentUserId),
  });
