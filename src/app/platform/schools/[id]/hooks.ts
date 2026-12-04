import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CourseCreationInput,
  CourseUpdateInput,
  UpdateSchoolPayload,
  platformApi,
} from "../../api";

const READ_OPTS = { staleTime: 60 * 1000, refetchOnWindowFocus: false, retry: 1 } as const;

export function useSchoolDetail(schoolId: string) {
  return useQuery({
    queryKey: ["platform", "school", schoolId],
    queryFn: () => platformApi.getSchool(schoolId),
    ...READ_OPTS,
  });
}

const invalidateSchool = (queryClient: ReturnType<typeof useQueryClient>, schoolId: string) => {
  queryClient.invalidateQueries({ queryKey: ["platform", "school", schoolId] });
  queryClient.invalidateQueries({ queryKey: ["platform", "schools"] });
};

export function useUpdateSchoolDetail(schoolId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateSchoolPayload) => platformApi.updateSchool(schoolId, payload),
    onSuccess: () => invalidateSchool(queryClient, schoolId),
  });
}

export function useArchiveSchool(schoolId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => platformApi.archiveSchool(schoolId),
    onSuccess: () => invalidateSchool(queryClient, schoolId),
  });
}

export function useRestoreSchool(schoolId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => platformApi.restoreSchool(schoolId),
    onSuccess: () => invalidateSchool(queryClient, schoolId),
  });
}

export function useHardDeleteSchool(schoolId: string) {
  return useMutation({
    mutationFn: (confirmSlug: string) => platformApi.hardDeleteSchool(schoolId, confirmSlug),
  });
}

export function useStaff(schoolId: string) {
  return useQuery({
    queryKey: ["platform", "school", schoolId, "staff"],
    queryFn: () => platformApi.listStaff(schoolId),
    ...READ_OPTS,
  });
}

export function useResetStaffPassword(schoolId: string) {
  return useMutation({
    mutationFn: (userId: string) => platformApi.resetStaffPassword(schoolId, userId),
  });
}

export function useFiscalYears(schoolId: string) {
  return useQuery({
    queryKey: ["platform", "school", schoolId, "fiscal-years"],
    queryFn: () => platformApi.listFiscalYears(schoolId),
    ...READ_OPTS,
  });
}

const invalidateFiscalYears = (queryClient: ReturnType<typeof useQueryClient>, schoolId: string) => {
  queryClient.invalidateQueries({ queryKey: ["platform", "school", schoolId, "fiscal-years"] });
  queryClient.invalidateQueries({ queryKey: ["platform", "school", schoolId] });
};

export function useCreateFiscalYear(schoolId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { title: string; startDate: string; endDate: string; isCurrent?: boolean }) =>
      platformApi.createFiscalYear(schoolId, payload),
    onSuccess: () => invalidateFiscalYears(queryClient, schoolId),
  });
}

export function useSetCurrentFiscalYear(schoolId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fiscalYearId: string) => platformApi.setCurrentFiscalYear(schoolId, fiscalYearId),
    onSuccess: () => invalidateFiscalYears(queryClient, schoolId),
  });
}

export function useCloseFiscalYear(schoolId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fiscalYearId: string) => platformApi.closeFiscalYear(schoolId, fiscalYearId),
    onSuccess: () => invalidateFiscalYears(queryClient, schoolId),
  });
}

export function usePreviewCarryForward(schoolId: string) {
  return useMutation({
    mutationFn: (fiscalYearId: string) => platformApi.previewCarryForward(schoolId, fiscalYearId),
  });
}

export function useApplyCarryForward(schoolId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fiscalYearId: string) => platformApi.applyCarryForward(schoolId, fiscalYearId),
    onSuccess: () => invalidateFiscalYears(queryClient, schoolId),
  });
}

export function usePlatformCourses(schoolId: string) {
  return useQuery({
    queryKey: ["platform", "school", schoolId, "courses"],
    queryFn: () => platformApi.listCourses(schoolId),
    ...READ_OPTS,
  });
}

const invalidateCourses = (queryClient: ReturnType<typeof useQueryClient>, schoolId: string) =>
  queryClient.invalidateQueries({ queryKey: ["platform", "school", schoolId, "courses"] });

export function useCreatePlatformCourse(schoolId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CourseCreationInput) => platformApi.createCourse(schoolId, data),
    onSuccess: () => invalidateCourses(queryClient, schoolId),
  });
}

export function useUpdatePlatformCourse(schoolId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CourseUpdateInput }) =>
      platformApi.updateCourse(schoolId, id, data),
    onSuccess: () => invalidateCourses(queryClient, schoolId),
  });
}

export function useDeletePlatformCourse(schoolId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => platformApi.deleteCourse(schoolId, id),
    onSuccess: () => invalidateCourses(queryClient, schoolId),
  });
}

export function useRenamePlatformCourseLevel(schoolId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, classId, name }: { courseId: string; classId: string; name: string }) =>
      platformApi.renameCourseLevel(schoolId, courseId, classId, name),
    onSuccess: () => invalidateCourses(queryClient, schoolId),
  });
}
