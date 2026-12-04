import { useQuery } from "@tanstack/react-query";
import { studentPwaApi, AttendanceLog } from "@/service/student-pwa/api";

interface AttendanceResponse {
  logs: AttendanceLog[];
}

export const useStudentAttendance = (from?: string, to?: string) => {
  return useQuery<AttendanceResponse>({
    queryKey: ["studentAttendance", from, to],
    queryFn: async () => {
      const response = await studentPwaApi.getMyAttendance(from, to);
      if (Array.isArray(response)) return { logs: response as AttendanceLog[] };
      return response as AttendanceResponse;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
