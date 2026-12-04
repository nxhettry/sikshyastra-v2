import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export interface LibrarySettings {
  _id?: string;
  library: {
    name: string;
    code: string;
    address: string;
    phone: string;
    email: string;
    website?: string;
  };
  borrowing: {
    maxBooksPerUser: number;
    defaultLoanPeriodDays: number;
    maxRenewalTimes: number;
    reservationExpiryDays: number;
  };
  fines: {
    enableFines: boolean;
    finePerDayRate: number;
    maxFineAmount: number;
    gracePeriodDays: number;
  };
  notifications: {
    enableEmailNotifications: boolean;
    enableSMSNotifications: boolean;
    dueDateReminderDays: number;
    overdueReminderIntervalDays: number;
  };
  system: {
    enableBarcodePrinting: boolean;
    defaultBookCondition: string;
    defaultBookLocation: string;
    autoCalculateFines: boolean;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

export const useLibrarySettings = (options?: { enabled?: boolean }) => {
  return useQuery<LibrarySettings>({
    queryKey: ["library", "settings"],
    queryFn: async () => {
      const response = await apiClient.get<LibrarySettings>("/admin/library/settings");
      return response;
    },
    enabled: options?.enabled ?? true,
    // Settings don't change often — cache for 5 minutes to avoid refetching
    // every time a tab re-mounts.
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
};

export const useUpdateLibrarySettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: LibrarySettings) => {
      const response = await apiClient.put<LibrarySettings>("/admin/library/settings", data);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library", "settings"] });
    },
  });
};
