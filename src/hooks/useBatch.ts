import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { batchApi, type BatchFilters, type BatchInput, type BatchRecord } from "@/service/batch/api";

interface UseBatchesOptions {
  enabled?: boolean;
}

export const useBatches = (filters?: BatchFilters, options?: UseBatchesOptions) => {
  return useQuery<{ batches: BatchRecord[]; total: number }>({
    queryKey: ["batches", filters],
    queryFn: () => batchApi.getAll(filters),
    enabled: options?.enabled ?? true,
    staleTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};

export const useCreateBatch = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: BatchInput) => batchApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["academic-years"] });
    },
  });
};

export const useUpdateBatch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<BatchInput> }) => batchApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
    },
  });
};

export const useDeleteBatch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => batchApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["classes"] });
    },
  });
};
