import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BulkMarkStaffAttendanceInput,
  MarkStaffAttendanceInput,
  ResolveStaffAttendanceInput,
  StaffAttendanceFilters,
  StaffAttendanceRangeFilters,
  StaffAttendanceRow,
  staffAttendanceApi,
} from "@/service/staff-attendance/api";

export const useStaffAttendance = (filters: StaffAttendanceFilters) => {
  return useQuery<StaffAttendanceRow[]>({
    queryKey: ["staff-attendance", filters],
    queryFn: () => staffAttendanceApi.getForDate(filters),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useStaffAttendanceRange = (filters: StaffAttendanceRangeFilters | undefined) => {
  return useQuery<StaffAttendanceRow[]>({
    queryKey: ["staff-attendance-range", filters],
    queryFn: () => staffAttendanceApi.getForRange(filters!),
    enabled: !!filters,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

const invalidateStaffAttendance = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ["staff-attendance"] });
  queryClient.invalidateQueries({ queryKey: ["staff-attendance-range"] });
};

export const useMarkStaffAttendance = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: MarkStaffAttendanceInput) => staffAttendanceApi.mark(data),
    onSuccess: () => {
      invalidateStaffAttendance(queryClient);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to mark attendance");
    },
  });
};

export const useBulkMarkStaffAttendance = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: BulkMarkStaffAttendanceInput) => staffAttendanceApi.bulkMark(data),
    onSuccess: (result) => {
      invalidateStaffAttendance(queryClient);
      toast.success(`Marked ${result.marked} staff member${result.marked === 1 ? "" : "s"} present`);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to bulk-mark attendance");
    },
  });
};

export const useResolveStaffAttendance = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ResolveStaffAttendanceInput }) =>
      staffAttendanceApi.resolve(id, data),
    onSuccess: () => {
      invalidateStaffAttendance(queryClient);
      toast.success("Conflict resolved");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to resolve conflict");
    },
  });
};
