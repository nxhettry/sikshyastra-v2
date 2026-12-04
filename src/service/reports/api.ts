import { apiClient } from "@/lib/api/client";
import type { DayKey } from "@/lib/calendar";

export interface LabelCount {
  label: string;
  count: number;
}

const toQueryString = (filters: object) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters as Record<string, unknown>)) {
    if (value !== undefined && value !== null && value !== "") params.append(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
};

// ─── Attendance ─────────────────────────────────────────────────────────────

export interface AttendanceReportFilters {
  startDate: DayKey;
  endDate: DayKey;
  classId?: string;
  departmentId?: string;
}

export type AttendanceDayKind = "school" | "weekend" | "holiday" | "upcoming";

export interface AttendanceStatusBreakdown {
  present: number;
  late: number;
  halfday: number;
  absent: number;
  leave: number;
  needsReview: number;
}

export interface AttendanceTrendPoint {
  date: DayKey;
  kind: AttendanceDayKind;
  attended: number;
  counted: number;
  rate: number | null;
}

export interface AttendanceGroupSummary {
  members: number;
  avgRate: number | null;
  lowCount: number;
}

export interface StudentAttendanceRow {
  userId: string;
  name: string;
  rollNumber: string | null;
  classLabel: string;
  attended: number;
  absent: number;
  leave: number;
  schoolDays: number;
  rate: number | null;
}

export interface ClassAttendanceRow {
  classId: string | null;
  classLabel: string;
  students: number;
  avgRate: number | null;
  absentDays: number;
  low: number;
}

export interface StaffAttendanceRow {
  userId: string;
  name: string;
  department: string;
  attended: number;
  late: number;
  absent: number;
  leave: number;
  needsReview: number;
  schoolDays: number;
  rate: number | null;
}

export interface AttendanceReport {
  range: { startDate: DayKey; endDate: DayKey };
  through: DayKey;
  threshold: number;
  calendar: { schoolDays: number; holidays: number; weekends: number };
  students: {
    summary: AttendanceGroupSummary;
    status: AttendanceStatusBreakdown;
    trend: AttendanceTrendPoint[];
    classes: ClassAttendanceRow[];
    low: StudentAttendanceRow[];
  };
  staff: {
    summary: AttendanceGroupSummary;
    status: AttendanceStatusBreakdown;
    trend: AttendanceTrendPoint[];
    people: StaffAttendanceRow[];
  };
}

// ─── Performance ────────────────────────────────────────────────────────────

export interface PerformanceExamOption {
  id: string;
  title: string;
  academicYear: string;
  examType: string;
  startDate: string;
  published: boolean;
}

export interface PerformanceReportFilters {
  examId: string;
  classId?: string;
}

export interface PerformanceStats {
  avgPct: number | null;
  passRate: number | null;
  highest: number | null;
  lowest: number | null;
}

export interface PerformanceStudentRow {
  studentId: string;
  name: string;
  classLabel: string;
  obtained: number;
  full: number;
  pct: number | null;
  /** null while none of the student's subjects are marked yet. */
  passed: boolean | null;
  failedSubjects: string[];
  absentSubjects: number;
}

export interface PerformanceReport {
  exam: { id: string; title: string; academicYear: string; examType: string; published: boolean };
  summary: {
    students: number;
    avgPct: number | null;
    passRate: number | null;
    highestPct: number | null;
    failed: number;
    withAbsence: number;
    subjects: number;
  };
  grades: LabelCount[];
  classes: (PerformanceStats & {
    classSectionId: string;
    classLabel: string;
    students: number;
    topStudent: { name: string; pct: number | null } | null;
  })[];
  subjects: (PerformanceStats & { subjectId: string; subjectName: string; classLabel: string; students: number })[];
  toppers: (PerformanceStudentRow & { rank: number })[];
  atRisk: PerformanceStudentRow[];
  atRiskTotal: number;
}

// ─── Schedule ───────────────────────────────────────────────────────────────

export interface ScheduleReportFilters {
  classId?: string;
  teacherId?: string;
}

export interface TeacherLoadRow {
  teacherId: string;
  name: string;
  periods: number;
  minutes: number;
  classes: number;
  subjects: number;
  daysTeaching: number;
  busiestDay: string | null;
  busiestDayPeriods: number;
}

export interface ScheduleConflict {
  teacherName: string;
  day: string;
  first: { classLabel: string; time: string };
  second: { classLabel: string; time: string };
}

export interface ScheduleReport {
  asOf: DayKey;
  summary: {
    periods: number;
    teachingHours: number;
    teachers: number;
    avgPeriodsPerTeacher: number | null;
    unstaffed: number;
    classes: number;
    conflicts: number;
  };
  teachers: TeacherLoadRow[];
  idleTeachers: { teacherId: string; name: string }[];
  classes: { classId: string; classLabel: string; periods: number; hours: number; subjects: number; unstaffed: number }[];
  days: LabelCount[];
  subjects: LabelCount[];
  conflicts: ScheduleConflict[];
}

// ─── User activity ──────────────────────────────────────────────────────────

export interface ActivityReportFilters {
  startDate: DayKey;
  endDate: DayKey;
  role?: string;
}

export interface ActivityReport {
  range: { startDate: DayKey; endDate: DayKey };
  trackingSince: DayKey | null;
  summary: {
    logins: number;
    activeUsers: number;
    accounts: number;
    adoptionPct: number | null;
    loginsPerActiveUser: number | null;
    mobileShare: number | null;
  };
  trend: { date: DayKey; logins: number; users: number }[];
  roles: { role: string; accounts: number; activeUsers: number; logins: number; adoptionPct: number | null }[];
  devices: LabelCount[];
  hours: { hour: number; count: number }[];
  topUsers: { userId: string; name: string; role: string; logins: number; lastLogin: string }[];
  inactive: { userId: string; name: string; role: string; lastLogin: string | null }[];
  inactiveTotal: number;
}

export const reportsApi = {
  attendance: (filters: AttendanceReportFilters) =>
    apiClient.get<AttendanceReport>(`/reports/attendance${toQueryString(filters)}`),

  performanceExams: () => apiClient.get<{ exams: PerformanceExamOption[] }>("/reports/performance/exams"),

  performance: (filters: PerformanceReportFilters) =>
    apiClient.get<PerformanceReport>(`/reports/performance${toQueryString(filters)}`),

  schedule: (filters: ScheduleReportFilters) =>
    apiClient.get<ScheduleReport>(`/reports/schedule${toQueryString(filters)}`),

  activity: (filters: ActivityReportFilters) =>
    apiClient.get<ActivityReport>(`/reports/activity${toQueryString(filters)}`),
};
