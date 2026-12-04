import { apiClient } from "@/lib/api/client";

export interface DashboardRecentUser {
  id: string;
  fullname: string;
  email: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export interface DashboardRecentLogbook {
  id: string;
  teacherName: string;
  subjectName: string;
  className: string;
  topic: string;
  sessionDate: string;
  duration: number;
  isLateEntry: boolean;
}

export interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  totalStaff: number;
  logbookEntriesThisMonth: number;
  attendanceRateToday: number;
  recentUsers: DashboardRecentUser[];
  recentLogbooks: DashboardRecentLogbook[];
}

export const dashboardApi = {
  getStats: () => apiClient.get<DashboardStats>("/dashboard/stats"),
};
