import { useQuery } from "@tanstack/react-query";
import { studentPwaApi, LinkedStudentData } from "@/service/student-pwa/api";

interface LinkedStudentsResponse {
  items?: LinkedStudentData[];
  data?: LinkedStudentData[];
}

export const useLinkedStudents = (enabled = true) => {
  return useQuery<LinkedStudentData[]>({
    queryKey: ["linkedStudents"],
    queryFn: async () => {
      const response = (await studentPwaApi.getLinkedStudents()) as LinkedStudentsResponse | LinkedStudentData[];
      if (Array.isArray(response)) return response;
      if (Array.isArray((response as LinkedStudentsResponse).items)) return (response as LinkedStudentsResponse).items!;
      if (Array.isArray((response as LinkedStudentsResponse).data)) return (response as LinkedStudentsResponse).data!;
      return [];
    },
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled,
  });
};
