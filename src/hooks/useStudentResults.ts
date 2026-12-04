import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { studentPwaApi, type StudentReportCard } from "@/service/student-pwa/api";

interface ResultsResponse {
  items: StudentReportCard[];
}

export const useStudentResults = () => {
  const { user } = useAuth();

  return useQuery<ResultsResponse>({
    queryKey: ["studentResults", user?.id],
    queryFn: () => studentPwaApi.getMyResults(),
    enabled: Boolean(user?.id),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};
