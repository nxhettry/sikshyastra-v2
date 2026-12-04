import { useQuery } from "@tanstack/react-query";

export interface FiscalYearRecord {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  status: string;
  isCurrent: boolean;
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

const fetchFiscalYears = async (): Promise<FiscalYearRecord[]> => {
  const response = await fetch("/api/fiscal-year");
  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(errorBody?.message || "Failed to fetch fiscal years");
  }
  const body: ApiEnvelope<FiscalYearRecord[]> = await response.json();
  return body.data;
};

export function useFiscalYears(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["fiscal-years"],
    queryFn: fetchFiscalYears,
    enabled: options?.enabled ?? true,
    staleTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}
