import { apiClient } from "@/lib/api/client";

export interface ClassPeriod {
  startTime: string;
  endTime: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  teacherId: string;
  teacherName: string;
  roomNumber?: string;
  isBreak: boolean;
  breakType?: string;
}

export interface ClassDay {
  day: string;
  periods: ClassPeriod[];
}

export interface ClassTimetable {
  classId: string;
  sectionId?: string;
  days: ClassDay[];
  cachedAt: string;
}

export interface ScheduleFilters {
  teacherId?: string;
  academicYear?: string;
  semester?: string;
  isActive?: boolean;
}

// Teacher schedules are no longer authored per teacher; they are derived from
// the class routine grid. Only the teacher-scoped read remains, and the server
// builds it from routines (see backend scheduleService.getSchedules).
export const scheduleApi = {
  getMySchedule: async (filters?: ScheduleFilters) => {
    const params = new URLSearchParams();

    if (filters?.teacherId) params.append("teacherId", filters.teacherId);
    if (filters?.academicYear)
      params.append("academicYear", filters.academicYear);
    if (filters?.semester) params.append("semester", filters.semester);
    if (filters?.isActive !== undefined)
      params.append("isActive", String(filters.isActive));

    const queryString = params.toString();
    const url = queryString
      ? `/schedule/teacher?${queryString}`
      : "/schedule/teacher";

    return apiClient.get(url);
  },

  // classId is the flat class row id (a section row for sectioned classes);
  // the server maps it onto the routine's class/section identity.
  getClassTimetable: (classId: string) =>
    apiClient.get<ClassTimetable>(`/schedule/class/${classId}`),
};
