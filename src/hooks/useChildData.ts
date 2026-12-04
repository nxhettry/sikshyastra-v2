import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FEE_ACCOUNT_STALE_TIME } from "@/hooks/useStudentFees";
import {
  studentPwaApi,
  AttendanceLog,
  ExamResult,
  StudentFeeAccount,
} from "@/service/student-pwa/api";

interface ChildAttendanceResponse {
  logs: AttendanceLog[];
}

interface ChildResultsResponse {
  results: ExamResult[];
}

interface ChildHomeworkResponse {
  homeworks: Record<string, unknown>[];
}

export const useChildAttendance = (studentUserId: string, from?: string, to?: string) => {
  return useQuery<ChildAttendanceResponse>({
    queryKey: ["childAttendance", studentUserId, from, to],
    queryFn: async () => {
      const response = await studentPwaApi.getChildAttendance(studentUserId, from, to);
      return response as ChildAttendanceResponse;
    },
    enabled: !!studentUserId,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useChildAccount = (studentUserId: string, admissionId?: string) => {
  return useQuery<StudentFeeAccount>({
    queryKey: ["childAccount", studentUserId, admissionId ?? "current"],
    queryFn: () => studentPwaApi.getChildAccount(studentUserId, admissionId),
    enabled: !!studentUserId,
    staleTime: FEE_ACCOUNT_STALE_TIME,
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
  });
};

export const useChildResults = (studentUserId: string) => {
  return useQuery<ChildResultsResponse>({
    queryKey: ["childResults", studentUserId],
    queryFn: async () => {
      const response = await studentPwaApi.getChildResults(studentUserId);
      return response as ChildResultsResponse;
    },
    enabled: !!studentUserId,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useChildHomework = (studentUserId: string) => {
  return useQuery<ChildHomeworkResponse>({
    queryKey: ["childHomework", studentUserId],
    queryFn: async () => {
      const response = await studentPwaApi.getChildHomework(studentUserId);
      return response as ChildHomeworkResponse;
    },
    enabled: !!studentUserId,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
