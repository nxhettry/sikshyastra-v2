import { apiClient } from "@/lib/api/client";
import { ClassSchemaType } from "./schema";

export interface ClassFilters {
  grade?: string;
  academicYear?: string;
  batchId?: string;
  search?: string;
  isActive?: boolean;
}

export const classApi = {
  create: async (data: ClassSchemaType) => {
    return apiClient.post("/class", data);
  },

  createMany: async (data: { names: string[] } & Omit<ClassSchemaType, "name">) => {
    return apiClient.post("/class/bulk", data);
  },

  getAll: async (filters?: ClassFilters) => {
    const params = new URLSearchParams();

    if (filters?.grade) params.append("grade", filters.grade);
    if (filters?.academicYear)
      params.append("academicYear", filters.academicYear);
    if (filters?.batchId) params.append("batchId", filters.batchId);
    if (filters?.search) params.append("search", filters.search);
    if (filters?.isActive !== undefined)
      params.append("isActive", String(filters.isActive));

    const queryString = params.toString();
    const url = queryString ? `/class?${queryString}` : "/class";

    return apiClient.get(url);
  },

  getById: async (id: string) => {
    return apiClient.get(`/class/${id}`);
  },

  update: async (id: string, data: Partial<ClassSchemaType>) => {
    return apiClient.put(`/class/${id}`, data);
  },

  delete: async (id: string) => {
    return apiClient.delete(`/class/${id}`);
  },

  permanentlyDelete: async (id: string) => {
    return apiClient.delete(`/class/${id}?permanent=true`);
  },
};
