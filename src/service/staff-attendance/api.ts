import { apiClient } from "@/lib/api/client";

export type StaffAttendanceStatus = "present" | "absent" | "late" | "halfday" | "leave";

export interface StaffAttendanceRow {
  id: string | null;
  userId: string;
  fullname: string;
  departmentId: string | null;
  date: string;
  status: StaffAttendanceStatus | "needs_review" | null;
  manualStatus: StaffAttendanceStatus | null;
  source: "manual" | "biometric" | "reconciled" | null;
  note: string | null;
  biometricCheckIn: string | null;
  biometricCheckOut: string | null;
}

export interface StaffAttendanceFilters {
  date: string;
  departmentId?: string;
}

export interface StaffAttendanceRangeFilters {
  startDate: string;
  endDate: string;
  departmentId?: string;
  userId?: string;
}

export interface MarkStaffAttendanceInput {
  userId: string;
  date: string;
  status: StaffAttendanceStatus;
  note?: string;
}

export interface BulkMarkStaffAttendanceInput {
  date: string;
  status?: StaffAttendanceStatus;
  userIds?: string[];
  departmentId?: string;
}

export interface ResolveStaffAttendanceInput {
  status: StaffAttendanceStatus;
}

const buildQuery = (filters: StaffAttendanceFilters | StaffAttendanceRangeFilters) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.append(key, value as string);
  }
  return params.toString();
};

export const staffAttendanceApi = {
  getForDate: async (filters: StaffAttendanceFilters) => {
    return await apiClient.get<StaffAttendanceRow[]>(`/staff-attendance?${buildQuery(filters)}`);
  },

  getForRange: async (filters: StaffAttendanceRangeFilters) => {
    return await apiClient.get<StaffAttendanceRow[]>(`/staff-attendance/range?${buildQuery(filters)}`);
  },

  mark: async (data: MarkStaffAttendanceInput) => {
    return await apiClient.post<StaffAttendanceRow>("/staff-attendance/mark", data);
  },

  bulkMark: async (data: BulkMarkStaffAttendanceInput) => {
    return await apiClient.post<{ marked: number }>("/staff-attendance/bulk-mark", data);
  },

  resolve: async (id: string, data: ResolveStaffAttendanceInput) => {
    return await apiClient.post<StaffAttendanceRow>(`/staff-attendance/${id}/resolve`, data);
  },
};
