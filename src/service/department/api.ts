import { apiClient } from "@/lib/api/client";

export interface DepartmentHead {
  id: string;
  fullname: string;
  email: string | null;
  role: string;
}

export interface Department {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  headUserId: string | null;
  head: DepartmentHead | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count: { staff: number };
}

export interface DepartmentFilters {
  search?: string;
  status?: "all" | "active" | "inactive";
}

export interface DepartmentInput {
  name: string;
  code?: string;
  description?: string;
  headUserId?: string;
  isActive?: boolean;
}

const buildQuery = (filters?: DepartmentFilters) => {
  const params = new URLSearchParams();
  if (filters?.search) params.append("search", filters.search);
  if (filters?.status) params.append("status", filters.status);
  return params.toString();
};

export const departmentApi = {
  getAll: async (filters?: DepartmentFilters) => {
    const queryString = buildQuery(filters);
    const url = queryString ? `/department?${queryString}` : "/department";
    return await apiClient.get<Department[]>(url);
  },

  create: async (data: DepartmentInput) => {
    return await apiClient.post<Department>("/department", data);
  },

  update: async (id: string, data: Partial<DepartmentInput>) => {
    return await apiClient.put<Department>(`/department/${id}`, data);
  },

  delete: async (id: string) => {
    return await apiClient.delete(`/department/${id}`);
  },
};
