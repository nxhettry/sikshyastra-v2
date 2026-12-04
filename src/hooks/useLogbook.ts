import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  logbookApi,
  LogbookAnalyticsFilters,
  LogbookFilters,
  LogbookEntryData,
} from "@/service/logbook/api";
import { toast } from "sonner";

const invalidateLogbookQueries = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ["logbooks"] });
  queryClient.invalidateQueries({ queryKey: ["myLogbooks"] });
  queryClient.invalidateQueries({ queryKey: ["logbookAnalytics"] });
};

interface LogbookResponse {
  _id: string;
  teacherId: string | null;
  scheduleId: string | null;
  classId: string | null;
  sectionId?: string | null;
  subjectId: string | null;
  sessionDate: string;
  startTime: string;
  endTime: string;
  duration: number;
  unit: string;
  unitLabel: string;
  topic: string;
  topicLabel: string;
  methodology: string;
  methodologyOther?: string;
  media: string;
  mediaOther?: string;
  description?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface LogbooksResponse {
  logbooks: LogbookResponse[];
  total: number;
  filters?: LogbookFilters;
}

export const useLogbooks = (filters?: LogbookFilters) => {
  return useQuery<LogbooksResponse>({
    queryKey: ["logbooks", filters],
    queryFn: async () => {
      const response = await logbookApi.getAll(filters);
      return response as LogbooksResponse;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  });
};

export const useMyLogbooks = (filters?: LogbookFilters) => {
  return useQuery<LogbooksResponse>({
    queryKey: ["myLogbooks", filters],
    queryFn: async () => {
      const response = await logbookApi.getMyLogbooks(filters);
      return response as LogbooksResponse;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  });
};

export const useLogbookAnalytics = (filters: LogbookAnalyticsFilters | null) => {
  return useQuery({
    queryKey: ["logbookAnalytics", filters],
    queryFn: () => logbookApi.getAnalytics(filters as LogbookAnalyticsFilters),
    enabled: !!filters,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};

export const useLogbook = (id: string) => {
  return useQuery<LogbookResponse>({
    queryKey: ["logbook", id],
    queryFn: async () => {
      const response = await logbookApi.getById(id);
      return (
        (response as { logbook?: LogbookResponse }).logbook ||
        (response as LogbookResponse)
      );
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  });
};

export const useCreateLogbookEntry = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: LogbookEntryData) => {
      const response = await logbookApi.create(data);
      return response as LogbookResponse;
    },
    onSuccess: () => {
      invalidateLogbookQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ["courseProgress"] });

      toast.success("Logbook entry created successfully");
    },

    onError: (error: Error) => {
      console.error("Error creating logbook entry:", error);
      toast.error("Failed to create logbook entry", { description: error.message });
    },
  });
};

export const useUpdateLogbookEntry = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<LogbookEntryData>;
    }) => {
      const response = await logbookApi.update(id, data);
      return response as LogbookResponse;
    },
    onSuccess: () => {
      invalidateLogbookQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ["logbook"] });
    },
    onError: (error: Error) => {
      console.error("Error updating logbook entry:", error);
      throw error;
    },
  });
};
