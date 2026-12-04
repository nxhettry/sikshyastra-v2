import { useQuery } from "@tanstack/react-query";
import { scheduleApi, ScheduleFilters, type ClassTimetable } from "@/service/schedule/api";

interface SchedulesResponse {
  schedules: Record<string, unknown>[];
  total: number;
  filters: ScheduleFilters;
}

export const useMySchedules = (filters?: ScheduleFilters) => {
  return useQuery<SchedulesResponse>({
    queryKey: ["mySchedules", filters],
    queryFn: async () => {
      const response = await scheduleApi.getMySchedule(filters);
      return response as SchedulesResponse;
    },
    staleTime: 10 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useClassTimetable = (classId?: string) => {
  return useQuery<ClassTimetable>({
    queryKey: ["classTimetable", classId],
    queryFn: () => scheduleApi.getClassTimetable(classId as string),
    enabled: !!classId,
    staleTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
