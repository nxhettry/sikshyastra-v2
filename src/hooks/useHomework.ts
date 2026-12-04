import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  homeworkApi,
  HomeworkFilters,
  HomeworkEntryData,
} from "@/service/homework/api";
import { toast } from "sonner";

export interface HomeworkRef {
  _id: string;
  name?: string;
  code?: string;
}

export interface HomeworkResponse {
  _id: string;
  teacherId: HomeworkRef | string | null;
  classId: HomeworkRef | string | null;
  classLabel: string;
  sectionId?: HomeworkRef | null;
  sectionLabel?: string;
  subjectId: HomeworkRef | string | null;
  title: string;
  description?: string;
  assignedDate: string;
  dueDate?: string | null;
  attachments: string[];
  createdAt: string;
  updatedAt: string;
}

interface HomeworksResponse {
  homeworks: HomeworkResponse[];
  total: number;
  filters?: HomeworkFilters;
}

export const useHomeworks = (filters?: HomeworkFilters) => {
  return useQuery<HomeworksResponse>({
    queryKey: ["homeworks", filters],
    queryFn: async () => {
      const response = await homeworkApi.getAll(filters);
      return response as HomeworksResponse;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  });
};

export const useMyHomeworks = (filters?: HomeworkFilters) => {
  return useQuery<HomeworksResponse>({
    queryKey: ["myHomeworks", filters],
    queryFn: async () => {
      const response = await homeworkApi.getMyHomeworks(filters);
      return response as HomeworksResponse;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  });
};

export const useHomework = (id?: string) => {
  return useQuery<HomeworkResponse>({
    queryKey: ["homework", id],
    queryFn: async () => {
      const response = await homeworkApi.getById(id as string);
      return response as HomeworkResponse;
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  });
};

const invalidateHomeworks = (
  queryClient: ReturnType<typeof useQueryClient>,
) => {
  queryClient.invalidateQueries({ queryKey: ["homeworks"] });
  queryClient.invalidateQueries({ queryKey: ["myHomeworks"] });
};

export const useCreateHomework = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: HomeworkEntryData) => {
      const response = await homeworkApi.create(data);
      return response as HomeworkResponse;
    },
    onSuccess: () => {
      invalidateHomeworks(queryClient);
      toast.success("Homework assigned successfully");
    },
    onError: (error: Error) => {
      console.error("Error assigning homework:", error);
      toast.error("Failed to assign homework");
    },
  });
};

export const useUpdateHomework = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<HomeworkEntryData>;
    }) => {
      const response = await homeworkApi.update(id, data);
      return response as HomeworkResponse;
    },
    onSuccess: () => {
      invalidateHomeworks(queryClient);
    },
    onError: (error: Error) => {
      console.error("Error updating homework:", error);
      throw error;
    },
  });
};

export const useDeleteHomework = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await homeworkApi.delete(id);
      return id;
    },
    onSuccess: () => {
      invalidateHomeworks(queryClient);
      toast.success("Homework deleted");
    },
    onError: (error: Error) => {
      console.error("Error deleting homework:", error);
      toast.error("Failed to delete homework");
    },
  });
};
