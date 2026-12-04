import { apiClient } from "@/lib/api/client";

export interface BatchRecord {
  _id: string;
  name: string;
  courseId: string | null;
  academicYear: string;
  academicYearId:
    | string
    | {
        _id: string;
        title: string;
        status?: string;
      };
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BatchInput {
  name: string;
  // Which Course this intake cohort belongs to (e.g. "BIT 2081 Batch" ->
  // the BIT course) — required when creating a batch.
  courseId: string;
  academicYearId: string;
  academicYear?: string;
  description?: string;
  isActive?: boolean;
}

export interface BatchFilters {
  academicYearId?: string;
  courseId?: string;
  search?: string;
  isActive?: boolean;
}

export const batchApi = {
  create: (data: BatchInput) => apiClient.post<BatchRecord>("/batch", data),
  update: (id: string, data: Partial<BatchInput>) => apiClient.put<BatchRecord>(`/batch/${id}`, data),
  delete: (id: string) => apiClient.delete<{ message: string }>(`/batch/${id}`),
  getAll: (filters?: BatchFilters) => {
    const params = new URLSearchParams();

    if (filters?.academicYearId) params.set("academicYearId", filters.academicYearId);
    if (filters?.courseId) params.set("courseId", filters.courseId);
    if (filters?.search) params.set("search", filters.search);
    if (typeof filters?.isActive === "boolean") params.set("isActive", String(filters.isActive));

    const query = params.toString();

    return apiClient.get<{ batches: BatchRecord[]; total: number }>(
      `/batch${query ? `?${query}` : ""}`,
    );
  },
};