import { useQuery, useMutation, useQueryClient, UseMutationResult } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryFormData {
  name: string;
  description?: string;
}

interface UseCategoriesOptions {
  enabled?: boolean;
}

export const useCategories = (activeOnly = true, options?: UseCategoriesOptions) => {
  return useQuery<Category[]>({
    queryKey: ["library", "categories", { activeOnly }],
    queryFn: async () => {
      const response = await apiClient.get<Category[]>(`/admin/library/categories?activeOnly=${activeOnly}`);
      return response;
    },
    enabled: options?.enabled ?? true,
    staleTime: 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
};

export const useCreateCategory = (): UseMutationResult<Category, Error, CategoryFormData> => {
  const queryClient = useQueryClient();
  
  return useMutation<Category, Error, CategoryFormData>({
    mutationFn: async (data: CategoryFormData) => {
      const response = await apiClient.post<Category>("/admin/library/categories", data);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library", "categories"] });
    },
  });
};