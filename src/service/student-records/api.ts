import { apiClient } from "@/lib/api/client";
import type { MissingHierarchyDiff } from "@/lib/student-bulk/hierarchy-types";

export interface StudentRecordFilters {
  sortBy?: "classRoll";
  search?: string;
  // Page size — backend caps at 100. Default on server is 50 when omitted.
  limit?: number;
  // 1-based page index. Either supply `page` OR `offset` (offset wins if both).
  page?: number;
  offset?: number;
  status?:
    | "pending_admission"
    | "active"
    | "graduated"
    | "transferred"
    | "withdrawn"
    | "inactive";
  classId?: string;
  batchId?: string;
  academicYear?: string;
  // AcademicYear.id (not the free-text `academicYear` label above). Pass this
  // only when browsing a non-current year — the backend then sources the
  // list from StudentEnrollment history instead of live StudentProfile data.
  academicYearId?: string;
  // When provided: for optional subjects, filters to enrolled students only.
  subjectId?: string;
  // When provided, returns only this specific student (focus/pre-selection).
  studentId?: string;
}

export interface OptionalSubjectEnrollment {
  studentId: string;
  subjectId: string;
  academicYear: string;
  subject: {
    id: string;
    name: string;
    code: string;
    classId: string;
    category: string;
    isCompulsory: boolean;
    credits: number | null;
  };
}

export interface SetOptionalSubjectsInput {
  subjectIds: string[];
  academicYear: string;
}

export interface StudentGuardianInput {
  guardianId: string;
  relationship:
    | "father"
    | "mother"
    | "guardian"
    | "brother"
    | "sister"
    | "uncle"
    | "aunt"
    | "grandfather"
    | "grandmother"
    | "other";
  isPrimary?: boolean;
  isEmergencyContact?: boolean;
  canPickup?: boolean;
  livesWithStudent?: boolean;
  notes?: string;
}

export interface StudentDocumentInput {
  category: string;
  name: string;
  url: string;
  fileType?: string;
  fileSize?: number;
  description?: string;
}

export interface StudentTimelineEntryInput {
  title: string;
  description?: string;
  entryType: string;
  category: string;
  priority?: "low" | "normal" | "high" | "urgent";
  occurredAt?: string;
  visibleToGuardian?: boolean;
  isConfidential?: boolean;
  metadata?: Record<string, unknown>;
}

export interface StudentRecordStudentInput {
  fullname: string;
  phone: string;
  email?: string;
  address?: string;
  username?: string;
  password?: string;
  isActive?: boolean;
  admissionNumber?: string;
  rollNumber?: string;
  photoUrl?: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  nationality?: string;
  religion?: string;
  casteEthnicity?: "DALIT" | "JANAJATI" | "BRAHMIN_CHHETRI" | "MADHESI" | "MUSLIM" | "OTHER";
  motherTongue?: string;
  disabilityType?: "NONE" | "PHYSICAL" | "VISUAL" | "HEARING" | "INTELLECTUAL" | "MULTIPLE";
  hasEcdExperience?: boolean;
  scholarshipType?: "NONE" | "DALIT" | "FEMALE" | "MARGINALIZED" | "MARTYR_CHILD" | "MERIT_BASED";
  province?: string;
  district?: string;
  municipality?: string;
  wardNumber?: number;
  identificationNumber?: string;
  house?: string;
  previousSchool?: string;
  medicalNotes?: string;
  allergies?: string[];
  medications?: string[];
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  academicYear?: string;
  classId?: string;
  sectionId?: string;
  batchId?: string;
  admissionDate?: string;
  joinedOn?: string;
  exitDate?: string;
  exitReason?: string;
  status?:
    | "pending_admission"
    | "active"
    | "graduated"
    | "transferred"
    | "withdrawn"
    | "inactive";
  notes?: string;
}

export interface CreateStudentRecordInput {
  student: StudentRecordStudentInput;
  guardians?: StudentGuardianInput[];
  documents?: StudentDocumentInput[];
  timelineEntries?: StudentTimelineEntryInput[];
}

export interface UpdateStudentRecordInput {
  student?: Partial<StudentRecordStudentInput>;
  guardians?: StudentGuardianInput[];
  timelineEntries?: StudentTimelineEntryInput[];
}

export interface StudentRecordListItem {
  id: string;
  fullname: string;
  username: string;
  email?: string;
  phone: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  primaryGuardianName?: string | null;
  primaryGuardianPhone?: string | null;
  // Set when this row was sourced from StudentEnrollment history (a past
  // academic year) rather than the student's live StudentProfile. Guardian/
  // document/timeline counts and completion aren't tracked per-year, so they
  // come back zero/null here — don't render them as if they applied to that
  // year.
  isHistorical?: boolean;
  profile: null | {
    id: string;
    admissionNumber?: string;
    rollNumber?: string;
    photoUrl?: string;
    academicYear?: string;
    status: string;
    // Raw StudentEnrollment status for that year (CURRENT/PROMOTED/REPEATED/
    // GRADUATED/LEFT/TRANSFERRED) — only present on historical rows.
    enrollmentStatus?: string;
    classId?: string;
    sectionId?: string;
    batchId?: string;
    class?: {
      id: string;
      name: string;
      grade?: string;
    } | null;
    section?: {
      id: string;
      name: string;
      grade?: string;
    } | null;
    batch?: {
      id: string;
      name: string;
      academicYear?: string;
    } | null;
    guardianCount: number;
    documentCount: number;
    timelineCount: number;
    completion: number | null;
  };
}

export interface StudentRecordPagination {
  page: number;
  limit: number;
  offset: number;
  total: number;
  totalPages: number;
}

export interface StudentRecordListResponse {
  items: StudentRecordListItem[];
  summary: {
    totalStudents: number;
    activeStudents: number;
    inactiveStudents: number;
    profilesCompleted: number;
    totalDocuments: number;
  };
  pagination: StudentRecordPagination;
  filters: StudentRecordFilters;
}

export interface StudentRecordDetail {
  student: {
    id: string;
    fullname: string;
    username: string;
    email?: string;
    phone: string;
    address?: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
  };
  profile: null | {
    id: string;
    admissionNumber?: string;
    rollNumber?: string;
    photoUrl?: string;
    dateOfBirth?: string;
    gender?: string;
    bloodGroup?: string;
    nationality?: string;
    religion?: string;
    casteEthnicity?: "DALIT" | "JANAJATI" | "BRAHMIN_CHHETRI" | "MADHESI" | "MUSLIM" | "OTHER";
    motherTongue?: string;
    disabilityType?: "NONE" | "PHYSICAL" | "VISUAL" | "HEARING" | "INTELLECTUAL" | "MULTIPLE";
    hasEcdExperience?: boolean;
    scholarshipType?: "NONE" | "DALIT" | "FEMALE" | "MARGINALIZED" | "MARTYR_CHILD" | "MERIT_BASED";
    province?: string;
    district?: string;
    municipality?: string;
    wardNumber?: number;
    identificationNumber?: string;
    house?: string;
    previousSchool?: string;
    medicalNotes?: string;
    allergies: string[];
    medications: string[];
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    emergencyContactRelation?: string;
    academicYear?: string;
    admissionDate?: string;
    joinedOn?: string;
    exitDate?: string;
    exitReason?: string;
    status: string;
    notes?: string;
    classId?: string;
    sectionId?: string;
    batchId?: string;
    class?: {
      id: string;
      name: string;
      grade?: string;
    } | null;
    section?: {
      id: string;
      name: string;
      grade?: string;
    } | null;
    batch?: {
      id: string;
      name: string;
      academicYear?: string;
    } | null;
    completion: number;
  };
  guardians: Array<{
    id: string;
    relationship: string;
    isPrimary: boolean;
    isEmergencyContact: boolean;
    canPickup: boolean;
    livesWithStudent: boolean;
    notes?: string;
    fullName: string;
    phone: string;
    email?: string;
    occupation?: string;
    address?: string;
    linkedStudentsCount: number;
  }>;
  siblings: Array<{
    id: string;
    fullname: string;
    admissionNumber?: string;
    academicYear?: string;
    status?: string;
    class?: {
      id: string;
      name: string;
      grade?: string;
    } | null;
    section?: {
      id: string;
      name: string;
      grade?: string;
    } | null;
  }>;
  documents: Array<{
    id: string;
    category: string;
    name: string;
    url: string;
    fileType?: string;
    fileSize?: number;
    description?: string;
    uploadedBy?: string;
    uploadedAt: string;
  }>;
  timeline: Array<{
    id: string;
    title: string;
    description?: string;
    entryType: string;
    category: string;
    priority: string;
    occurredAt: string;
    visibleToGuardian: boolean;
    isConfidential: boolean;
    metadata?: Record<string, unknown>;
  }>;
  stats: {
    guardianCount: number;
    siblingCount: number;
    documentCount: number;
    timelineCount: number;
  };
}

export interface StudentRecordCreateResponse {
  record: StudentRecordDetail;
  provisioning: {
    username: string;
    password: string;
    autoGenerated: boolean;
  };
}

export interface BulkUploadRow {
  rowNumber: number;
  [key: string]: string | number;
}

export interface BulkRowFieldError {
  field: string;
  message: string;
  /** Set when the row is only blocked on a not-yet-created AcademicYear/Batch/Class/Section. */
  code?: "MISSING_ACADEMIC_YEAR" | "MISSING_BATCH" | "MISSING_CLASS" | "MISSING_SECTION";
}

export interface BulkRowResult {
  rowNumber: number;
  valid: boolean;
  errors: BulkRowFieldError[];
  preview: {
    fullname: string | null;
    phone: string | null;
    academicYear: string | null;
    className: string | null;
    sectionName: string | null;
    batchName: string | null;
  };
}

export interface BulkValidationSummary {
  total: number;
  valid: number;
  invalid: number;
}

export interface BulkValidateResponse {
  rows: BulkRowResult[];
  summary: BulkValidationSummary;
  missingHierarchy: MissingHierarchyDiff;
}

export interface BulkCommitCredential {
  rowNumber: number;
  fullname: string;
  username: string;
  password: string;
  autoGenerated: boolean;
}

export interface BulkCommitResponse {
  created: number;
  credentials: BulkCommitCredential[];
}

export interface BulkResetCredential {
  studentId: string;
  fullname: string;
  admissionNumber: string | null;
  className: string | null;
  username: string;
  password: string;
}

export interface BulkResetResponse {
  resetCount: number;
  credentials: BulkResetCredential[];
}

// Shape of ApiClientError.details on a 409 cooldown-block response.
export interface BulkResetCooldownBlocked {
  blocked: Array<{ studentId: string; fullname: string; nextEligibleAt: string }>;
}

const buildQueryString = (filters?: StudentRecordFilters) => {
  const params = new URLSearchParams();

  if (filters?.sortBy) params.set("sortBy", filters.sortBy);
  if (filters?.academicYearId) params.set("academicYearId", filters.academicYearId);
  if (filters?.search) params.set("search", filters.search);
  if (filters?.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters?.page !== undefined) params.set("page", String(filters.page));
  if (filters?.offset !== undefined) params.set("offset", String(filters.offset));
  if (filters?.status) params.set("status", filters.status);
  if (filters?.classId) params.set("classId", filters.classId);
  if (filters?.batchId) params.set("batchId", filters.batchId);
  if (filters?.academicYear) params.set("academicYear", filters.academicYear);
  if (filters?.subjectId) params.set("subjectId", filters.subjectId);
  if (filters?.studentId) params.set("studentId", filters.studentId);

  const query = params.toString();
  return query ? `?${query}` : "";
};

export const studentRecordsApi = {
  getAll: (filters?: StudentRecordFilters) =>
    apiClient.get<StudentRecordListResponse>(`/student-records${buildQueryString(filters)}`),

  getById: (studentId: string) =>
    apiClient.get<StudentRecordDetail>(`/student-records/${studentId}`),

  create: (data: CreateStudentRecordInput) =>
    apiClient.post<StudentRecordCreateResponse>("/student-records", data),

  bulkValidate: (rows: BulkUploadRow[]) =>
    apiClient.post<BulkValidateResponse>("/student-records/bulk/validate", { rows }),

  bulkCommit: (rows: BulkUploadRow[]) =>
    apiClient.post<BulkCommitResponse>("/student-records/bulk/commit", { rows }),

  update: (studentId: string, data: UpdateStudentRecordInput) =>
    apiClient.put<StudentRecordDetail>(`/student-records/${studentId}`, data),

  addDocument: (studentId: string, data: StudentDocumentInput) =>
    apiClient.post<StudentRecordDetail>(`/student-records/${studentId}/documents`, data),

  addTimelineEntry: (studentId: string, data: StudentTimelineEntryInput) =>
    apiClient.post<StudentRecordDetail>(`/student-records/${studentId}/timeline`, data),

  getOptionalSubjects: (studentId: string) =>
    apiClient.get<OptionalSubjectEnrollment[]>(
      `/student-records/${studentId}/optional-subjects`,
    ),

  setOptionalSubjects: (studentId: string, data: SetOptionalSubjectsInput) =>
    apiClient.put<OptionalSubjectEnrollment[]>(
      `/student-records/${studentId}/optional-subjects`,
      data,
    ),

  delete: (studentId: string) =>
    apiClient.delete<{ deleted: boolean }>(`/student-records/${studentId}`),

  bulkResetPasswords: (studentIds: string[], override = false) =>
    apiClient.post<BulkResetResponse>("/student-records/bulk/reset-passwords", { studentIds, override }),
};
