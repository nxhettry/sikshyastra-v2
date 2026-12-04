import { apiClient } from "@/lib/api/client";

export interface ClassTestResultEntry {
  id: string;
  classTestId: string;
  studentId: string;
  marksObtained: number | null;
  isAbsent: boolean;
  remarks: string | null;
}

export interface ClassTest {
  id: string;
  classId: string;
  sectionId: string | null;
  subjectId: string;
  teacherId: string;
  academicYear: string;
  title: string;
  testDate: string;
  fullMarks: number;
  passMarks: number | null;
  status: "draft" | "published";
  weight: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  subject: { id: string; name: string; code: string } | null;
  teacher: { id: string; fullname: string } | null;
  results: ClassTestResultEntry[];
}

export interface ClassTestRosterRow {
  studentUserId: string;
  fullname: string;
  rollNumber: string | null;
  marksObtained: number | null;
  isAbsent: boolean | null;
  remarks: string | null;
}

export interface ClassTestListResponse {
  items: ClassTest[];
  total: number;
  limit: number;
  offset: number;
}

export interface ClassTestFilters {
  classId?: string;
  sectionId?: string;
  subjectId?: string;
  teacherId?: string;
  academicYear?: string;
  status?: "draft" | "published";
  limit?: number;
  offset?: number;
}

export interface CreateClassTestInput {
  classId: string;
  sectionId?: string;
  subjectId: string;
  academicYear: string;
  title: string;
  testDate: string;
  fullMarks: number;
  passMarks?: number;
  notes?: string;
}

export interface UpdateClassTestInput {
  title?: string;
  testDate?: string;
  fullMarks?: number;
  passMarks?: number | null;
  notes?: string | null;
}

export interface ResultEntryInput {
  studentId: string;
  marksObtained?: number | null;
  isAbsent?: boolean;
  remarks?: string | null;
}

const buildQuery = (params: Record<string, unknown>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) search.append(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
};

export const classTestApi = {
  list: (filters: ClassTestFilters = {}) =>
    apiClient.get<ClassTestListResponse>(
      `/class-test${buildQuery(filters as Record<string, unknown>)}`
    ),

  getById: (id: string) => apiClient.get<ClassTest>(`/class-test/${id}`),

  create: (data: CreateClassTestInput) => apiClient.post<ClassTest>("/class-test", data),

  update: (id: string, data: UpdateClassTestInput) =>
    apiClient.put<ClassTest>(`/class-test/${id}`, data),

  delete: (id: string) => apiClient.delete<{ message: string }>(`/class-test/${id}`),

  publish: (id: string) => apiClient.post<ClassTest>(`/class-test/${id}/publish`, {}),

  getRoster: (id: string) => apiClient.get<ClassTestRosterRow[]>(`/class-test/${id}/roster`),

  saveResults: (id: string, results: ResultEntryInput[]) =>
    apiClient.post<ClassTest>(`/class-test/${id}/results`, { results }),

  getMyResults: () =>
    apiClient.get<Array<ClassTestResultEntry & { classTest: ClassTest }>>(
      "/class-test/me/results"
    ),
};
