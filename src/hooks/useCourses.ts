import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { BillingCycle, MonthRange } from "@/service/accounting/api";

export type CourseLevelUnit = "year" | "semester" | "trimester";
export type CoursePromotionCadence = "annual" | "semester" | "trimester" | "manual";
// What the create/edit form actually offers — "system" in the sense schools
// and universities use it ("annual system" vs "semester system").
export type CourseSystem = "annual" | "semester" | "trimester";

export const periodsPerYearBySystem: Record<CourseSystem, number> = {
  annual: 1,
  semester: 2,
  trimester: 3,
};

export type CourseLevel = {
  id: string;
  name: string;
  levelNumber: number | null;
  isActive: boolean;
};

export type Course = {
  id: string;
  title: string;
  totalLevels: number;
  durationYears: number | null;
  levelUnit: CourseLevelUnit;
  promotionCadence: CoursePromotionCadence;
  isDefault: boolean;
  isActive: boolean;
  defaultBillingCycle: BillingCycle;
  createdAt: string;
  updatedAt: string;
  classes: CourseLevel[];
};

export type CourseCreationInput = {
  title: string;
  durationYears: number;
  system: CourseSystem;
  levelNames?: string[];
  isDefault?: boolean;
  defaultBillingCycle?: BillingCycle;
  /** The course's session in the current academic year, when it differs from the year. */
  session?: { startDate: string; endDate: string; semesters?: MonthRange[] };
};

export type CourseUpdateInput = {
  title?: string;
  durationYears?: number;
  isDefault?: boolean;
  isActive?: boolean;
  defaultBillingCycle?: BillingCycle;
};

type ApiFieldError = {
  field?: string;
  message: string;
};

type DetailedError = Error & {
  details?: ApiFieldError[];
};

const parseErrorBody = async (response: Response, fallbackMessage: string) => {
  const errorBody = await response.json().catch(() => null);
  const error = new Error(errorBody?.message || fallbackMessage) as DetailedError;
  error.details = Array.isArray(errorBody?.error) ? errorBody.error : undefined;
  throw error;
};

const fetchCourses = async (): Promise<Course[]> => {
  const response = await fetch("/api/course");
  if (!response.ok) return parseErrorBody(response, "Failed to fetch courses");
  const body = await response.json();
  return body.data || [];
};

const createCourse = async (data: CourseCreationInput): Promise<Course> => {
  const response = await fetch("/api/course", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) return parseErrorBody(response, "Failed to create course");
  const body = await response.json();
  return body.data;
};

const updateCourse = async (id: string, data: CourseUpdateInput): Promise<Course> => {
  const response = await fetch(`/api/course/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) return parseErrorBody(response, "Failed to update course");
  const body = await response.json();
  return body.data;
};

const deleteCourse = async (id: string): Promise<{ message: string }> => {
  const response = await fetch(`/api/course/${id}`, { method: "DELETE" });
  if (!response.ok) return parseErrorBody(response, "Failed to delete course");
  const body = await response.json();
  return body.data;
};

const renameLevel = async (courseId: string, classId: string, name: string): Promise<CourseLevel> => {
  const response = await fetch(`/api/course/${courseId}/levels/${classId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) return parseErrorBody(response, "Failed to rename level");
  const body = await response.json();
  return body.data;
};

export function useCourses() {
  return useQuery({
    queryKey: ["courses"],
    queryFn: fetchCourses,
    staleTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCourse,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["accounting", "course-sessions"] });
    },
  });
}

export function useUpdateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CourseUpdateInput }) => updateCourse(id, data),
    onSuccess: (_course, { data }) => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      // The billing system shapes sessions and installment schedules.
      if (data.defaultBillingCycle)
        queryClient.invalidateQueries({ queryKey: ["accounting"] });
    },
  });
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCourse(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["courses"] }),
  });
}

export function useRenameCourseLevel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, classId, name }: { courseId: string; classId: string; name: string }) =>
      renameLevel(courseId, classId, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["courses"] }),
  });
}
