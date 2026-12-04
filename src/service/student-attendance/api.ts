import { apiClient } from "@/lib/api/client";

export type StudentAttendanceStatus = "present" | "absent" | "late" | "halfday" | "leave";

export interface StudentAttendanceRow {
  id: string | null;
  userId: string;
  fullname: string;
  classId: string | null;
  rollNumber: string | null;
  date: string;
  status: StudentAttendanceStatus | "needs_review" | null;
  manualStatus: StudentAttendanceStatus | null;
  source: "manual" | "biometric" | "reconciled" | null;
  note: string | null;
  biometricCheckIn: string | null;
  biometricCheckOut: string | null;
}

export interface StudentAttendanceFilters {
  date: string;
  classId?: string;
}

export interface StudentAttendanceRangeFilters {
  startDate: string;
  endDate: string;
  classId?: string;
  studentId?: string;
}

export interface MarkStudentAttendanceInput {
  userId: string;
  date: string;
  status: StudentAttendanceStatus;
  note?: string;
}

export interface BulkMarkStudentAttendanceInput {
  date: string;
  status?: StudentAttendanceStatus;
  userIds?: string[];
  classId?: string;
}

export interface ResolveStudentAttendanceInput {
  status: StudentAttendanceStatus;
}

const buildQuery = (filters: StudentAttendanceFilters | StudentAttendanceRangeFilters) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.append(key, value as string);
  }
  return params.toString();
};

export const studentAttendanceApi = {
  getForDate: async (filters: StudentAttendanceFilters) => {
    return await apiClient.get<StudentAttendanceRow[]>(
      `/student-attendance?${buildQuery(filters)}`,
    );
  },

  getForRange: async (filters: StudentAttendanceRangeFilters) => {
    return await apiClient.get<StudentAttendanceRow[]>(
      `/student-attendance/range?${buildQuery(filters)}`,
    );
  },

  mark: async (data: MarkStudentAttendanceInput) => {
    return await apiClient.post<StudentAttendanceRow>("/student-attendance/mark", data);
  },

  bulkMark: async (data: BulkMarkStudentAttendanceInput) => {
    return await apiClient.post<{ marked: number }>("/student-attendance/bulk-mark", data);
  },

  resolve: async (id: string, data: ResolveStudentAttendanceInput) => {
    return await apiClient.post<StudentAttendanceRow>(`/student-attendance/${id}/resolve`, data);
  },
};
