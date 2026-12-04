import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  accountingApi,
  type CourseSessionInput,
  type CourseSessions,
  type StudentBillingCycles,
} from "@/service/accounting/api";

const SESSIONS_KEY = ["accounting", "course-sessions"] as const;

export function useCourseSessions(academicYearId?: string) {
  return useQuery({
    queryKey: [...SESSIONS_KEY, academicYearId ?? "current"],
    queryFn: (): Promise<CourseSessions> => accountingApi.listCourseSessions(academicYearId),
    staleTime: 60_000,
  });
}

export function useSaveCourseSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, ...data }: CourseSessionInput & { courseId: string }) =>
      accountingApi.saveCourseSession(courseId, data),
    onSuccess: ({ changed }) => {
      // Sessions move award periods, invoice projections and installment schedules.
      qc.invalidateQueries({ queryKey: ["accounting"] });
      if (changed) toast.success("Course session saved");
      else toast.info("Nothing changed — the session already has these settings");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useStudentBillingCycles(studentId: string, enabled = true) {
  return useQuery({
    queryKey: ["accounting", "student-billing-cycles", studentId],
    queryFn: (): Promise<StudentBillingCycles> => accountingApi.getStudentBillingCycles(studentId),
    enabled: enabled && Boolean(studentId),
    staleTime: 5 * 60_000,
  });
}
