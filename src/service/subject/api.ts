import { apiClient } from "@/lib/api/client";
import { SubjectSchemaType } from "@/service/subject/schema";

export interface SubjectFilters {
  category?: string;
  search?: string;
  isCompulsory?: boolean;
  isActive?: boolean;
  classId?: string;
}

export const subjectApi = {
  create: async (data: SubjectSchemaType) => {
    return apiClient.post("/subject", data);
  },

  bulkCreate: async (
    classId: string,
    subjects: Omit<SubjectSchemaType, "classId">[],
  ) => {
    return apiClient.post("/subject/bulk", { classId, subjects });
  },

  getAll: async (filters?: SubjectFilters) => {
    const params = new URLSearchParams();

    if (filters?.category) params.append("category", filters.category);
    if (filters?.search) params.append("search", filters.search);
    if (filters?.isCompulsory !== undefined)
      params.append("isCompulsory", String(filters.isCompulsory));
    if (filters?.isActive !== undefined)
      params.append("isActive", String(filters.isActive));
    if (filters?.classId) params.append("classId", filters.classId);

    const queryString = params.toString();
    const url = queryString ? `/subject?${queryString}` : "/subject";

    return apiClient.get(url);
  },

  getById: async (id: string) => {
    return apiClient.get(`/subject/${id}`);
  },

  update: async (id: string, data: Partial<SubjectSchemaType>) => {
    return apiClient.put(`/subject/${id}`, data);
  },

  delete: async (id: string) => {
    return apiClient.delete(`/subject/${id}`);
  },

  permanentlyDelete: async (id: string) => {
    return apiClient.delete(`/subject/${id}?permanent=true`);
  },
};
