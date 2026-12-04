import { apiClient } from "@/lib/api/client";
import type { ExamResult } from "@/models/exam.model";
import type {
  CreateExamInput,
  UpdateExamInput,
  UpsertExamResultsInput,
  UpsertExamAssignmentsInput,
  UpdateExamAssignmentInput,
  AssignmentStatusInput,
  ResultEntryToggleInput,
} from "./schema";

export interface SymbolNumberEntry {
  id: string;
  examId: string;
  studentId: string;
  classSectionId: string;
  symbolNo: string;
  sequence: number;
  examType: string;
  academicYear: string;
  issuedAt: string;
  issuedBy: string | null;
}

export interface ExamFilters {
  academicYear?: string;
  status?: "draft" | "finalized" | "archived";
  search?: string;
  finalized?: boolean;
  limit?: number;
  offset?: number;
}

export interface ExamResultFilters {
  classSectionId?: string;
  studentId?: string;
  subjectId?: string;
}

export interface RetakeCandidate {
  studentId: string; classSectionId: string; subjectId: string;
  marksObtained: number | null; fullMarks: number | null; passMarks: number | null;
}

export interface ExamResultListResponse {
  items: ExamResult[];
  total: number;
}

export interface StudentExamResult {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  marksObtained: number | null;
  fullMarks: number | null;
  passMarks: number | null;
  theoryMarks: number | null;
  practicalMarks: number | null;
  grade: string | null;
  gradePoint: number | null;
  passStatus: string | null;
  isAbsent: boolean;
  remarks: string | null;
  attendanceStatus: string | null;
}

export interface StudentExamSummary {
  totalMarksObtained: number;
  totalFullMarks: number;
  percentage: number | null;
  passStatus: string;
}

export interface StudentExamEntry {
  exam: {
    id: string;
    title: string;
    retakeOfId?: string | null;
    academicYear: string;
    startDate: string;
    endDate: string;
    resultsPublishedAt: string | null;
  };
  results: StudentExamResult[];
  summary: StudentExamSummary;
}

export interface StudentExamsResponse {
  items: StudentExamEntry[];
}

export type ResultEntryStatusValue =
  | "Draft"
  | "PendingReview"
  | "Submitted"
  | "Published"
  | "Locked";

export interface ExamAssignment {
  id: string;
  examId: string;
  classSectionId: string;
  subjectId: string;
  teacherId: string;
  status: ResultEntryStatusValue;
  canEditSubmitted: boolean;
  submittedAt: string | null;
  approvedAt: string | null;
  publishedAt: string | null;
  lockedAt: string | null;
}

export interface ExamAssignmentsResponse {
  items: ExamAssignment[];
  total: number;
}

export interface AssignmentSuggestion {
  classSectionId: string;
  subjectId: string;
  /** Routine teachers for the pair, best match first. */
  teacherIds: string[];
}

export interface AssignmentSuggestionsResponse {
  items: AssignmentSuggestion[];
}

export interface ExamRoutineRow {
  examDate: string;
  isHoliday: boolean;
  subjectId: string | null;
  subjectName: string | null;
  subjectCode: string | null;
  startTime: string | null;
  endTime: string | null;
  room: string | null;
}

export interface ExamRoutineItem {
  exam: {
    id: string;
    title: string;
    examType: string;
    academicYear: string;
    startDate: string;
    endDate: string;
  };
  classes: { classSectionId: string; classLabel: string; rows: ExamRoutineRow[] }[];
}

export interface ExamRoutinesResponse {
  items: ExamRoutineItem[];
}

export interface MyAssignmentExam {
  id: string;
  title: string;
  retakeOfId?: string | null;
  retakeRound?: number;
  academicYear: string;
  startDate: string;
  endDate: string;
  finalized: boolean;
  isCompleted: boolean;
  resultEntryEnabled: boolean;
  resultsPublishedAt: string | null;
  resultsLockedAt: string | null;
}

export interface MyAssignment {
  id: string;
  examId: string;
  classSectionId: string;
  subjectId: string;
  teacherId: string;
  status: ResultEntryStatusValue;
  canEditSubmitted: boolean;
  submittedAt: string | null;
  publishedAt: string | null;
  lockedAt: string | null;
  exam: MyAssignmentExam | null;
  subject: { id: string; name: string; code: string } | null;
  classSection: {
    id: string;
    name: string;
    grade: string;
    parentClassId: string | null;
    parentName: string | null;
  } | null;
}

export interface MyAssignmentsResponse {
  items: MyAssignment[];
}

const buildQuery = (params: object) => {
  const search = new URLSearchParams();
  Object.entries(params as Record<string, unknown>).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    search.append(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
};

export const examApi = {
  list: (filters?: ExamFilters) =>
    apiClient.get(`/exam${buildQuery(filters ?? {})}`),

  getById: (examId: string) => apiClient.get(`/exam/${examId}`),

  getRetakeCandidates: (examId: string) =>
    apiClient.get<{ sourceExamId: string; candidates: RetakeCandidate[] }>(`/exam/${examId}/retake-candidates`),

  createRetake: (examId: string, data: { title?: string; startDate: string; endDate: string; description?: string | null; dates: string[]; schedules: { classSectionId: string; examDate: string; subjectId?: string | null; startTime?: string | null; endTime?: string | null; room?: string | null }[]; candidates: { studentId: string; classSectionId: string; subjectIds: string[] }[] }) =>
    apiClient.post(`/exam/${examId}/retakes`, data),

  getBestResults: (examId: string) => apiClient.get<{ sourceExamId: string; results: ExamResult[] }>(`/exam/${examId}/best-results`),

  create: (data: CreateExamInput) => apiClient.post(`/exam`, data),

  update: (examId: string, data: UpdateExamInput) =>
    apiClient.put(`/exam/${examId}`, data),

  delete: (examId: string) => apiClient.delete(`/exam/${examId}`),

  saveDraft: (examId: string, label?: string) =>
    apiClient.post(`/exam/${examId}/draft`, label ? { label } : {}),

  finalize: (
    examId: string,
    payload?: { label?: string; allowEditsAfterFinalize?: boolean }
  ) => apiClient.post(`/exam/${examId}/finalize`, payload ?? {}),

  markCompleted: (examId: string) => apiClient.post(`/exam/${examId}/complete`, {}),

  publishResults: (examId: string) => apiClient.post(`/exam/${examId}/publish`, {}),

  toggleResultEntry: (examId: string, payload: ResultEntryToggleInput) =>
    apiClient.post(`/exam/${examId}/result-entry`, payload),

  listVersions: (examId: string) => apiClient.get(`/exam/${examId}/versions`),

  listAuditLogs: (examId: string) =>
    apiClient.get(`/exam/${examId}/audit-logs`),

  listAssignments: (examId: string) =>
    apiClient.get<ExamAssignmentsResponse>(`/exam/${examId}/assignments`),

  listAssignmentSuggestions: (examId: string) =>
    apiClient.get<AssignmentSuggestionsResponse>(`/exam/${examId}/assignments/suggestions`),

  listRoutines: (classSectionId?: string) =>
    apiClient.get<ExamRoutinesResponse>(`/exam/routines${buildQuery({ classSectionId })}`),

  listMyAssignments: () =>
    apiClient.get<MyAssignmentsResponse>(`/exam/assignments/mine`),

  upsertAssignments: (examId: string, payload: UpsertExamAssignmentsInput) =>
    apiClient.post(`/exam/${examId}/assignments`, payload),

  updateAssignment: (
    examId: string,
    assignmentId: string,
    payload: UpdateExamAssignmentInput
  ) => apiClient.patch(`/exam/${examId}/assignments/${assignmentId}`, payload),

  getSymbolScheme: (examType: string) => apiClient.get(`/exam/symbol-scheme/${examType}`),

  upsertSymbolScheme: (data: { examType: string; code: string; template: string }) =>
    apiClient.put(`/exam/symbol-scheme`, data),

  generateSymbolNumbers: (examId: string, data?: { classSectionIds?: string[] }) =>
    apiClient.post<{ results: { classSectionId: string; created: number; skipped: number }[] }>(
      `/exam/${examId}/symbol-numbers`,
      data ?? {}
    ),

  listSymbolNumbers: (examId: string, classSectionId?: string) =>
    apiClient.get<SymbolNumberEntry[]>(
      `/exam/${examId}/symbol-numbers${classSectionId ? `?classSectionId=${classSectionId}` : ""}`
    ),

  updateAssignmentStatus: (
    examId: string,
    assignmentId: string,
    payload: AssignmentStatusInput
  ) => apiClient.post(`/exam/${examId}/assignments/${assignmentId}/status`, payload),

  listResults: (examId: string, filters?: ExamResultFilters) =>
    apiClient.get<ExamResultListResponse>(
      `/exam/${examId}/results${buildQuery(filters ?? {})}`,
    ),

  upsertResults: (examId: string, data: UpsertExamResultsInput) =>
    apiClient.post(`/exam/${examId}/results`, data),

  unlockResults: (
    examId: string,
    payload: { classSectionId: string; subjectId: string; reason?: string },
  ) => apiClient.post(`/exam/${examId}/results/unlock`, payload),

  getStudentExams: (studentId: string) =>
    apiClient.get<StudentExamsResponse>(`/exam/student/${studentId}`),
};
