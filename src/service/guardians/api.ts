import { apiClient } from "@/lib/api/client";

export interface GuardianFilters {
  search?: string;
  isActive?: boolean;
}

export interface GuardianInput {
  fullName: string;
  phone: string;
  email?: string;
  occupation?: string;
  address?: string;
  notes?: string;
  isActive?: boolean;
}

export interface GuardianProfile {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  occupation?: string;
  address?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  linkedStudentsCount: number;
}

export interface GuardianListResponse {
  items: GuardianProfile[];
  summary: {
    total: number;
    active: number;
    inactive: number;
  };
  filters: GuardianFilters;
}

const buildQueryString = (filters?: GuardianFilters) => {
  const params = new URLSearchParams();

  if (filters?.search) params.set("search", filters.search);
  if (filters?.isActive !== undefined) params.set("isActive", String(filters.isActive));

  const query = params.toString();
  return query ? `?${query}` : "";
};

export const guardiansApi = {
  list: (filters?: GuardianFilters) =>
    apiClient.get<GuardianListResponse>(`/guardians${buildQueryString(filters)}`),

  getById: (guardianId: string) =>
    apiClient.get<GuardianProfile>(`/guardians/${guardianId}`),

  create: (data: GuardianInput) =>
    apiClient.post<GuardianProfile>("/guardians", data),

  update: (guardianId: string, data: Partial<GuardianInput>) =>
    apiClient.put<GuardianProfile>(`/guardians/${guardianId}`, data),

  remove: (guardianId: string) =>
    apiClient.delete<{ id: string }>(`/guardians/${guardianId}`),
};
