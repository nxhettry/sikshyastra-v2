import { apiClient } from "@/lib/api/client";
import type { CourseProgressResult } from "@/service/course-progress/types";

export interface StudentProfileData {
  userId: string;
  studentProfileId: string | null;
  photoUrl: string | null;
  fullname: string;
  email: string | null;
  phone: string;
  rollNumber: string | null;
  admissionNumber: string | null;
  classId: string | null;
  sectionId: string | null;
  className: string | null;
  sectionName: string | null;
  academicYear: string | null;
  status: string;
  schoolBrand: StudentSchoolBrand | null;
}

export interface StudentSchoolBrand {
  schoolName: string;
  schoolNamePrefix: string | null;
  logoUrl: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  motto: string | null;
  registrationNo: string | null;
  receiptFooter: string | null;
  gradingScale: { min: number; grade: string; gpa: number }[] | null;
}

interface StudentRecordResponse {
  school: StudentSchoolBrand | null;
  student: { id: string; fullname: string; email: string | null; phone: string };
  profile: {
    id: string;
    photoUrl: string | null;
    rollNumber: string | null;
    admissionNumber: string | null;
    classId: string | null;
    sectionId: string | null;
    academicYear: string | null;
    status: string;
    class?: { name: string } | null;
    section?: { name: string } | null;
  } | null;
}

export interface LinkedStudentData {
  studentUserId: string;
  studentProfileId: string;
  fullname: string;
  email: string | null;
  phone: string;
  rollNumber: string | null;
  admissionNumber: string | null;
  classId: string | null;
  sectionId: string | null;
  academicYear: string | null;
  relationship: string;
  isPrimary: boolean;
}

export interface AttendanceLog {
  id: string;
  userId: string;
  timestamp: string;
  status: string;
}

export interface LedgerEntry {
  id: string;
  entryType: string;
  headKey: string;
  description: string;
  amount: number;
  runningBalance: number;
  period?: string;
  entryDate: string;
}

type NamedRef = { id: string; name: string } | string | undefined;

export interface FeeAdmission {
  id: string;
  admissionNo?: string;
  academicYear: string;
  admissionDate: string;
  classId: NamedRef;
  sectionId?: NamedRef;
  totalCharges: number;
  totalDiscounts: number;
  totalPaid: number;
  currentBalance: number;
  status: string;
}

export type FeeAdmissionSummary = Pick<
  FeeAdmission,
  "id" | "admissionNo" | "academicYear" | "admissionDate" | "classId" | "sectionId" | "currentBalance" | "status"
>;

export interface FeeReceipt {
  id: string;
  receiptNo: string;
  paymentDate: string;
  paymentMethod: string;
  amountPaid: number;
  closingBalance: number;
  notes?: string;
  isVoided: boolean;
}

export type FeeBucketStatus = "not_billed" | "billed" | "partial" | "paid";

export interface FeeBucket {
  period: string;
  label: string;
  isAdmission: boolean;
  charges: number;
  discounts: number;
  paid: number;
  due: number;
  status: FeeBucketStatus;
}

export interface FeeBalance {
  currentBalance: number;
  advanceCredit: number;
  buckets: FeeBucket[];
}

export interface StudentDharautiTransaction {
  id: string;
  type: string;
  amount: number;
  runningBalance: number;
  description: string | null;
  isVoided: boolean;
  createdAt: string;
}

export interface StudentDharauti {
  balance: number;
  transactions: StudentDharautiTransaction[];
}

export interface StudentFeeAccount {
  student: { id: string; fullname: string };
  admission: FeeAdmission | null;
  admissionsHistory: FeeAdmissionSummary[];
  ledgerEntries: LedgerEntry[];
  receipts: FeeReceipt[];
  balance: FeeBalance;
  dharauti: StudentDharauti;
}

export interface ExamResult {
  id: string;
  examId: string;
  subjectId: string;
  marksObtained: number | null;
  fullMarks: number | null;
  passMarks: number | null;
  grade: string | null;
  passStatus: string | null;
  isAbsent: boolean;
  publishedAt: string | null;
  exam: { title: string; startDate: string; endDate: string };
}

export interface StudentReportCardResult {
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

export interface StudentReportCard {
  exam: {
    id: string;
    title: string;
    retakeOfId?: string | null;
    retakeRound?: number;
    academicYear: string;
    startDate: string;
    endDate: string;
    resultsPublishedAt: string | null;
  };
  results: StudentReportCardResult[];
  summary: {
    totalMarksObtained: number;
    totalFullMarks: number;
    percentage: number | null;
    passStatus: string;
  };
}

const withAdmission = (path: string, admissionId?: string) =>
  admissionId ? `${path}?${new URLSearchParams({ admissionId }).toString()}` : path;

const buildDateQuery = (from?: string, to?: string) => {
  const params = new URLSearchParams();
  if (from) params.append("from", from);
  if (to) params.append("to", to);
  return params.toString();
};

export const studentPwaApi = {
  getMyProfile: async (): Promise<StudentProfileData> => {
    const { school, student, profile } = await apiClient.get<StudentRecordResponse>("/student-records/me");
    return {
      userId: student.id,
      studentProfileId: profile?.id ?? null,
      fullname: student.fullname,
      email: student.email,
      phone: student.phone,
      photoUrl: profile?.photoUrl ?? null,
      rollNumber: profile?.rollNumber ?? null,
      admissionNumber: profile?.admissionNumber ?? null,
      classId: profile?.classId ?? null,
      sectionId: profile?.sectionId ?? null,
      className: profile?.class?.name ?? null,
      sectionName: profile?.section?.name ?? null,
      academicYear: profile?.academicYear ?? null,
      status: profile?.status ?? "",
      schoolBrand: school,
    };
  },

  updateMyPhoto: (photoUrl: string) =>
    apiClient.patch<{ photoUrl: string | null }>("/student-records/me/photo", { photoUrl }),

  getMyAttendance: async (from?: string, to?: string) => {
    const q = buildDateQuery(from, to);
    return apiClient.get(q ? `/attendance/logs?${q}` : "/attendance/logs");
  },

  getMyFees: async (admissionId?: string) =>
    apiClient.get<StudentFeeAccount>(withAdmission("/accounting/me/account", admissionId)),

  getMyResults: async () =>
    apiClient.get<{ items: StudentReportCard[] }>("/exam/me/results"),

  getLinkedStudents: async () => apiClient.get("/guardians/me/students"),

  getChildAttendance: async (studentUserId: string, from?: string, to?: string) => {
    const q = buildDateQuery(from, to);
    const base = `/guardians/me/children/${studentUserId}/attendance`;
    return apiClient.get(q ? `${base}?${q}` : base);
  },

  getChildAccount: async (studentUserId: string, admissionId?: string) =>
    apiClient.get<StudentFeeAccount>(
      withAdmission(`/guardians/me/children/${studentUserId}/account`, admissionId)
    ),

  getChildCourses: async (studentUserId: string) =>
    apiClient.get<CourseProgressResult>(`/guardians/me/children/${studentUserId}/courses`),

  getChildResults: async (studentUserId: string) =>
    apiClient.get(`/guardians/me/children/${studentUserId}/results`),

  getChildHomework: async (studentUserId: string) =>
    apiClient.get(`/guardians/me/children/${studentUserId}/homework`),
};

// The derived ledger balance is what the admin screens show; the stored
// admission aggregate is only a fallback for older payloads.
export const selectOutstanding = (account?: StudentFeeAccount | null): number | null =>
  account?.balance?.currentBalance ?? account?.admission?.currentBalance ?? null;
