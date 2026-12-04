import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

interface LibrarySettingsData {
  settings: {
    maxActiveBorrows: number;
    borrowDurationDays: number;
    lateFeePerDay: number;
    currentAcademicYear: string;
  };
}

interface UpdateSettingsInput {
  maxActiveBorrows: number;
  borrowDurationDays: number;
  lateFeePerDay: number;
  currentAcademicYear: string;
}

export function useSettings() {
  return useQuery({
    queryKey: ["settings", "library"],
    queryFn: async () => {
      const raw = await apiClient.get<{ success: boolean; data: any }>(
        "/admin/library/settings"
      );
      const d = (raw as any)?.data ?? raw;
      return {
        settings: {
          maxActiveBorrows: d?.borrowing?.maxBooksPerUser ?? 2,
          borrowDurationDays: d?.borrowing?.defaultLoanPeriodDays ?? 14,
          lateFeePerDay: d?.fines?.finePerDayRate ?? 5,
          currentAcademicYear: d?.system?.currentAcademicYear ?? "2024-2025",
        },
      } as LibrarySettingsData;
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateSettingsInput) => {
      return apiClient.put("/admin/library/settings", {
        borrowing: {
          maxBooksPerUser: input.maxActiveBorrows,
          defaultLoanPeriodDays: input.borrowDurationDays,
        },
        fines: {
          finePerDayRate: input.lateFeePerDay,
        },
        system: {
          currentAcademicYear: input.currentAcademicYear,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings", "library"] });
    },
  });
}
