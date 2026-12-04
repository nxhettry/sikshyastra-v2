export type ExamStatus = "draft" | "finalized" | "archived";
export type ResultEntryStatus =
  | "Draft"
  | "PendingReview"
  | "Submitted"
  | "Published"
  | "Locked";

export interface ExamSchedule {
  id: string;
  examId: string;
  classSectionId: string;
  examDate: string;
  subjectId: string | null;
  startTime: string | null;
  endTime: string | null;
  room: string | null;
}

export interface ExamVersion {
  id: string;
  examId: string;
  label: string;
  status: "Draft" | "Finalized";
  snapshot: unknown;
  createdBy: string | null;
  createdAt: string;
}

export interface ExamAuditLog {
  id: string;
  examId: string;
  action: string;
  actor: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface Exam {
  id: string;
  title: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  description: string;
  classSectionIds: string[];
  dates: string[];
  status: ExamStatus;
  finalized: boolean;
  finalizedAt: string | null;
  allowEditsAfterFinalize: boolean;
  isCompleted: boolean;
  completedAt: string | null;
  completedBy: string | null;
  resultEntryEnabled: boolean;
  resultEntryEnabledAt: string | null;
  resultEntryEnabledBy: string | null;
  resultsPublishedAt: string | null;
  resultsLockedAt: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
  schedules?: ExamSchedule[];
  versions?: ExamVersion[];
  auditLogs?: ExamAuditLog[];
  assignments?: ExamResultAssignment[];
}

export interface ExamResult {
  id: string;
  examId: string;
  studentId: string;
  classSectionId: string;
  subjectId: string;
  marksObtained: number | null;
  fullMarks: number | null;
  passMarks: number | null;
  theoryMarks: number | null;
  practicalMarks: number | null;
  gradePoint: number | null;
  grade: string | null;
  remarks: string | null;
  attendanceStatus: string | null;
  passStatus: string | null;
  isAbsent: boolean;
  publishedAt: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExamResultAssignment {
  id: string;
  examId: string;
  classSectionId: string;
  subjectId: string;
  teacherId: string;
  status: ResultEntryStatus;
  canEditSubmitted: boolean;
  submittedAt: string | null;
  reviewedAt: string | null;
  approvedAt: string | null;
  publishedAt: string | null;
  lockedAt: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}
