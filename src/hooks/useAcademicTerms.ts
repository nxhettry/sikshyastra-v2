import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type TermType = "FULL_YEAR" | "SEMESTER" | "TRIMESTER";
export type TermStatus = "planned" | "active" | "closed";

export type AcademicTerm = {
  id: string;
  academicYearId: string;
  name: string;
  sequence: number;
  termType: TermType;
  startDate: string;
  endDate: string;
  status: TermStatus;
};

const parseErrorBody = async (response: Response, fallbackMessage: string): Promise<never> => {
  const errorBody = await response.json().catch(() => null);
  throw new Error(errorBody?.message || fallbackMessage);
};

const fetchTermsByYear = async (academicYearId: string): Promise<AcademicTerm[]> => {
  const response = await fetch(`/api/academic-term/year/${academicYearId}`);
  if (!response.ok) return parseErrorBody(response, "Failed to fetch academic terms");
  const body = await response.json();
  return body.data || [];
};

const setTermStatus = async ({ id, status }: { id: string; status: TermStatus }): Promise<AcademicTerm> => {
  const response = await fetch(`/api/academic-term/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) return parseErrorBody(response, "Failed to update academic term");
  const body = await response.json();
  return body.data;
};

/**
 * A year's terms, generated with the year itself and effectively static
 * afterwards — cached for an hour like the other structural reads. The year
 * is part of the key so switching years never serves another year's terms.
 */
export function useAcademicTerms(academicYearId: string | null) {
  return useQuery({
    queryKey: ["academic-terms", academicYearId],
    queryFn: () => fetchTermsByYear(academicYearId as string),
    enabled: Boolean(academicYearId),
    staleTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

export function useSetTermStatus(academicYearId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setTermStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["academic-terms", academicYearId] });
      queryClient.invalidateQueries({ queryKey: ["placement-term-grid"] });
    },
  });
}
