import { apiClient } from "@/lib/api/client";

export interface HomeworkFilters {
  teacherId?: string;
  classId?: string;
  sectionId?: string;
  subjectId?: string;
  assignedDate?: string;
  startDate?: string;
  endDate?: string;
  dueDate?: string;
  search?: string;
}

export interface HomeworkEntryData {
  title: string;
  description?: string;
  classId: string;
  classLabel: string;
  sectionId?: string;
  sectionLabel?: string;
  subjectId: string;
  assignedDate?: string;
  dueDate?: string;
  attachments?: string[];
}

const buildQuery = (filters?: HomeworkFilters) => {
  const params = new URLSearchParams();

  if (filters?.teacherId) params.append("teacherId", filters.teacherId);
  if (filters?.classId) params.append("classId", filters.classId);
  if (filters?.sectionId) params.append("sectionId", filters.sectionId);
  if (filters?.subjectId) params.append("subjectId", filters.subjectId);
  if (filters?.assignedDate)
    params.append("assignedDate", filters.assignedDate);
  if (filters?.startDate) params.append("startDate", filters.startDate);
  if (filters?.endDate) params.append("endDate", filters.endDate);
  if (filters?.dueDate) params.append("dueDate", filters.dueDate);
  if (filters?.search) params.append("search", filters.search);

  return params.toString();
};

export const homeworkApi = {
  create: async (data: HomeworkEntryData) => {
    return await apiClient.post("/homework", data);
  },

  getAll: async (filters?: HomeworkFilters) => {
    const queryString = buildQuery(filters);
    const url = queryString ? `/homework?${queryString}` : "/homework";
    return await apiClient.get(url);
  },

  getMyHomeworks: async (filters?: HomeworkFilters) => {
    const queryString = buildQuery(filters);
    const url = queryString ? `/homework/my?${queryString}` : "/homework/my";
    return await apiClient.get(url);
  },

  getById: async (id: string) => {
    return await apiClient.get(`/homework/${id}`);
  },

  update: async (id: string, data: Partial<HomeworkEntryData>) => {
    return await apiClient.put(`/homework/${id}`, data);
  },

  delete: async (id: string) => {
    return await apiClient.delete(`/homework/${id}`);
  },
};
