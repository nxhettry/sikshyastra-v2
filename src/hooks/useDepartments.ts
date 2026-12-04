import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Department,
  DepartmentFilters,
  DepartmentInput,
  departmentApi,
} from "@/service/department/api";

interface UseDepartmentsOptions {
  enabled?: boolean;
}

export const useDepartments = (filters?: DepartmentFilters, options?: UseDepartmentsOptions) => {
  return useQuery<Department[]>({
    queryKey: ["departments", filters],
    queryFn: () => departmentApi.getAll(filters),
    enabled: options?.enabled ?? true,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

const invalidateDepartments = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ["departments"] });
};

export const useCreateDepartment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: DepartmentInput) => departmentApi.create(data),
    onSuccess: () => {
      invalidateDepartments(queryClient);
      toast.success("Department created");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create department");
    },
  });
};

export const useUpdateDepartment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<DepartmentInput> }) =>
      departmentApi.update(id, data),
    onSuccess: () => {
      invalidateDepartments(queryClient);
      toast.success("Department updated");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update department");
    },
  });
};

export const useDeleteDepartment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => departmentApi.delete(id),
    onSuccess: () => {
      invalidateDepartments(queryClient);
      toast.success("Department deleted");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete department");
    },
  });
};
