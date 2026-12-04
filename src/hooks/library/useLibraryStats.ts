import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export interface LibraryStats {
  totalBooks: number;
  booksIssued: number;
  overdueBooks: number;
  totalFines: number;
  activeUsers: number;
  todayTransactions: number;
  availableBooks: number;
}

interface UseLibraryStatsOptions {
  enabled?: boolean;
}

export const useLibraryStats = (
  options?: UseLibraryStatsOptions,
): UseQueryResult<LibraryStats> => {
  return useQuery<LibraryStats>({
    queryKey: ["library", "stats"],
    queryFn: async () => {
      const response = await apiClient.get<LibraryStats>("/admin/library/stats");
      return response;
    },
    enabled: options?.enabled ?? true,
    staleTime: 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
};
