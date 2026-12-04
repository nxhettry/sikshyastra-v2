import { apiClient } from "@/lib/api/client";
import { LogbookFormSchemaType } from "./schema";

/** How many days back a teacher may file an entry — enforced by the backend too. */
export const LOGBOOK_MAX_BACKDATE_DAYS = 30;

export interface LogbookFilters {
  teacherId?: string;
  classId?: string;
  sectionId?: string;
  subjectId?: string;
  scheduleId?: string;
  sessionDate?: string;
  startDate?: string;
  endDate?: string;
  methodology?: string;
  status?: string;
  search?: string;
  /** Caps the result to the most recent N entries. */
  limit?: number;
}

export interface LogbookEntryData extends LogbookFormSchemaType {
  scheduleId?: string;
  classId?: string;
  sectionId?: string;
  subjectId?: string;
  sessionDate?: string;
  startTime?: string;
  endTime?: string;
  unitLabel?: string;
  topicLabel?: string;
  status?: string;
}

export interface LogbookAnalyticsFilters {
  startDate: string;
  endDate: string;
  teacherId?: string;
  classId?: string;
  subjectId?: string;
}

export interface LabelCount {
  label: string;
  count: number;
}

export interface TeacherLogbookStats {
  teacherId: string;
  teacherName: string;
  entries: number;
  minutes: number;
  approved: number;
  rejected: number;
  pending: number;
  late: number;
  lastEntryDate: string | null;
  expectedPeriods: number;
  loggedPeriods: number;
  compliancePct: number | null;
}

export interface MissedLogbookPeriod {
  date: string;
  teacherId: string;
  teacherName: string;
  classLabel: string;
  subjectName: string;
  startTime: string;
  endTime: string;
}

export interface SyllabusCoverageRow {
  classId: string;
  classLabel: string;
  subjectId: string;
  subjectName: string;
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  coveragePct: number;
  entriesInRange: number;
}

export interface LogbookAnalytics {
  range: { startDate: string; endDate: string };
  summary: {
    totalEntries: number;
    totalMinutes: number;
    approved: number;
    rejected: number;
    pending: number;
    lateEntries: number;
    activeTeachers: number;
    classesCovered: number;
    expectedPeriods: number;
    loggedPeriods: number;
    compliancePct: number | null;
    complianceThrough: string;
  };
  trend: { date: string; entries: number; minutes: number }[];
  methodology: LabelCount[];
  media: LabelCount[];
  teachers: TeacherLogbookStats[];
  missed: MissedLogbookPeriod[];
  missedTotal: number;
  syllabus: SyllabusCoverageRow[];
}

const toQueryString = (filters?: object) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, String(value));
    }
  }
  const query = params.toString();
  return query ? `?${query}` : "";
};

export const logbookApi = {
  create: async (data: LogbookEntryData) => {
    return await apiClient.post("/logbook", data);
  },

  getAll: async (filters?: LogbookFilters) => {
    return await apiClient.get(`/logbook${toQueryString(filters)}`);
  },

  getMyLogbooks: async (filters?: LogbookFilters) => {
    // The backend always scopes /my to the signed-in teacher.
    return await apiClient.get(`/logbook/my${toQueryString({ ...filters, teacherId: undefined })}`);
  },

  getAnalytics: async (filters: LogbookAnalyticsFilters) => {
    return await apiClient.get<LogbookAnalytics>(`/logbook/analytics${toQueryString(filters)}`);
  },

  getById: async (id: string) => {
    return await apiClient.get(`/logbook/${id}`);
  },

  update: async (id: string, data: Partial<LogbookEntryData>) => {
    return await apiClient.put(`/logbook/${id}`, data);
  },

  delete: async (id: string) => {
    return await apiClient.delete(`/logbook/${id}`);
  },
};
