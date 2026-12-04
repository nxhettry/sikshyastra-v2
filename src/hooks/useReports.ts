import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  reportsApi,
  type ActivityReportFilters,
  type AttendanceReportFilters,
  type PerformanceReportFilters,
  type ScheduleReportFilters,
} from "@/service/reports/api";

// Every report shares the "reports" root so calendar edits can refresh them all.
const REPORTS_KEY = "reports";

const reportQuery = {
  staleTime: 2 * 60 * 1000,
  refetchOnWindowFocus: false,
  placeholderData: keepPreviousData,
} as const;

export const useAttendanceReport = (filters: AttendanceReportFilters | null) =>
  useQuery({
    queryKey: [REPORTS_KEY, "attendance", filters],
    queryFn: () => reportsApi.attendance(filters!),
    enabled: !!filters,
    ...reportQuery,
  });

export const usePerformanceExams = () =>
  useQuery({
    queryKey: [REPORTS_KEY, "performance-exams"],
    queryFn: () => reportsApi.performanceExams(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

export const usePerformanceReport = (filters: PerformanceReportFilters | null) =>
  useQuery({
    queryKey: [REPORTS_KEY, "performance", filters],
    queryFn: () => reportsApi.performance(filters!),
    enabled: !!filters,
    ...reportQuery,
  });

export const useScheduleReport = (filters: ScheduleReportFilters) =>
  useQuery({
    queryKey: [REPORTS_KEY, "schedule", filters],
    queryFn: () => reportsApi.schedule(filters),
    ...reportQuery,
  });

export const useActivityReport = (filters: ActivityReportFilters | null) =>
  useQuery({
    queryKey: [REPORTS_KEY, "activity", filters],
    queryFn: () => reportsApi.activity(filters!),
    enabled: !!filters,
    ...reportQuery,
  });
