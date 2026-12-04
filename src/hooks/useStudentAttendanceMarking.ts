import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BulkMarkStudentAttendanceInput,
  MarkStudentAttendanceInput,
  ResolveStudentAttendanceInput,
  StudentAttendanceFilters,
  StudentAttendanceRangeFilters,
  StudentAttendanceRow,
  studentAttendanceApi,
} from "@/service/student-attendance/api";

export const useStudentAttendanceForDate = (filters: StudentAttendanceFilters) => {
  return useQuery<StudentAttendanceRow[]>({
    queryKey: ["student-attendance", filters],
    queryFn: () => studentAttendanceApi.getForDate(filters),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useStudentAttendanceRange = (
  filters: StudentAttendanceRangeFilters | undefined,
) => {
  return useQuery<StudentAttendanceRow[]>({
    queryKey: ["student-attendance-range", filters],
    queryFn: () => studentAttendanceApi.getForRange(filters!),
    enabled: !!filters,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

const invalidateStudentAttendance = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ["student-attendance"] });
  queryClient.invalidateQueries({ queryKey: ["student-attendance-range"] });
};

export const useMarkStudentAttendance = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: MarkStudentAttendanceInput) => studentAttendanceApi.mark(data),
    onSuccess: () => {
      invalidateStudentAttendance(queryClient);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to mark attendance");
    },
  });
};

export const useBulkMarkStudentAttendance = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: BulkMarkStudentAttendanceInput) => studentAttendanceApi.bulkMark(data),
    onSuccess: (result) => {
      invalidateStudentAttendance(queryClient);
      toast.success(`Marked ${result.marked} student${result.marked === 1 ? "" : "s"} present`);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to bulk-mark attendance");
    },
  });
};

export const useResolveStudentAttendance = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ResolveStudentAttendanceInput }) =>
      studentAttendanceApi.resolve(id, data),
    onSuccess: () => {
      invalidateStudentAttendance(queryClient);
      toast.success("Conflict resolved");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to resolve conflict");
    },
  });
};
