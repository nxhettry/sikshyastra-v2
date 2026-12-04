import { apiClient } from "@/lib/api/client";
import type { CalendarSystem } from "@/lib/calendar";
import type { MissingHierarchyDiff } from "@/lib/student-bulk/hierarchy-types";

/** Key of a head in the school's fee head catalog (see useFeeHeads). */
export type FeeHeadKey = string;

export type BillingFrequency =
  | "MONTHLY"
  | "ANNUAL"
  | "SEMI_ANNUAL"
  | "QUARTERLY"
  | "ONE_TIME";

export type ReceiptPaymentMethod =
  | "cash"
  | "bank_transfer"
  | "card"
  | "upi"
  | "online"
  | "other";

export interface FeeRuleHeadInput {
  headKey: FeeHeadKey;
  label: string;
  defaultAmount: number;
  billingFrequency?: BillingFrequency;
  chargeMonth?: number;
  isOptional?: boolean;
}

export interface FeeRuleInput {
  classId: string;
  sectionId?: string;
  batchId?: string;
  academicYear?: string;
  admissionFee: number;
  heads?: FeeRuleHeadInput[];
  isActive?: boolean;
}

export interface AdmissionLineInput {
  headKey: FeeHeadKey;
  label: string;
  amount: number;
}

export interface AdmissionDocumentInput {
  name: string;
  url: string;
  type?: string;
}

export interface AdmissionInput {
  studentMode: "existing" | "new";
  existingStudentId?: string;
  newStudent?: {
    fullname: string;
    phone: string;
    email?: string;
    address: string;
    password?: string;
  };
  classId: string;
  sectionId?: string;
  batchId: string;
  academicYear: string;
  admissionDate?: string;
  admissionFee?: number;
  discounts?: AdmissionLineInput[];
  additionalCharges?: AdmissionLineInput[];
  initialPaymentAmount?: number;
  initialPaymentMethod?: ReceiptPaymentMethod;
  notes?: string;
  documents?: AdmissionDocumentInput[];
}

export interface CollectionInput {
  studentUserId: string;
  charges?: AdmissionLineInput[];
  discountAmount?: number;
  amountPaid: number;
  paymentMethod?: ReceiptPaymentMethod;
  notes?: string;
  billingMonth?: string;
  /**
   * Which period bucket this payment settles: "auto" (oldest-unpaid first),
   * "admission", or a "YYYY-MM" month. When omitted, billingMonth is used as
   * the target if present, else "auto".
   */
  allocationTarget?: "auto" | "admission" | string;
}

/** One period bucket of a student's account (server-derived). */
export interface LedgerBucketView {
  period: string; // "admission" | "YYYY-MM"
  label: string; // "Admission" | "May 2026"
  isAdmission: boolean;
  charges: number;
  discounts: number;
  paid: number;
  due: number;
  status: "not_billed" | "billed" | "partial" | "paid";
}

/** Authoritative balance view shared by every account screen. */
export interface AccountBalance {
  currentBalance: number;
  advanceCredit: number;
  buckets: LedgerBucketView[];
}

export type DueHandling = "block" | "waive" | "carry_forward";

export type OverridableBlocker = "ACADEMIC_INCOMPLETE" | "LIBRARY_OUTSTANDING";
export type RollNumberStrategy = "clear" | "retain";

export interface PromoteStudentEntry {
  studentId: string;
  dueHandling: DueHandling;
  sectionId?: string;
  overrideBlockers?: OverridableBlocker[];
}

export interface PromoteStudentsInput {
  promotions: PromoteStudentEntry[];
  classId?: string;
  sectionId?: string;
  batchId?: string;
  /** Year title — what the accounting rows are tagged with. */
  academicYear?: string;
  /**
   * The target year and term by id, for the enrollment side. The title above
   * still tags accounting rows; resolving the year by title is only a
   * fallback, so send these whenever the ids are known.
   */
  academicYearId?: string;
  termId?: string;
  reason?: string;
  rollNumberStrategy?: RollNumberStrategy;
  isGraduation?: boolean;
}

export interface PromotionReadiness {
  studentId: string;
  fullname: string | null;
  outstandingBalance: number;
  advanceBalance: number;
  blockers: string[];
  warnings: string[];
}

export interface PreviewPromoteResponse {
  readiness: PromotionReadiness[];
  noFeeRule: boolean;
}

export interface PromotionStudentResult {
  studentId: string;
  success: boolean;
  skipped?: boolean;
  error?: string;
  /** Set when the promotion committed but the enrollment record did not follow. */
  enrollmentSyncError?: string;
  oldBalance?: number;
  advanceCarried?: number;
  newAdmissionId?: string;
}

export interface ReversePromotionResponse {
  reversed: boolean;
  reversedAdmissionId: string;
  reversedAdmissionNo: string;
  restoredAdmissionId: string;
  restoredAdmissionNo: string;
}

export interface PromoteStudentsResponse {
  results: PromotionStudentResult[];
  succeeded: number;
  skipped: number;
  failed: number;
  /**
   * Promotions that committed on the accounting side but whose enrollment
   * record could not be moved to match. Rare — the predictable conflicts are
   * refused before anything is written — and it means those students'
   * accounting and academic placement disagree until resolved.
   */
  enrollmentSyncFailed?: number;
  noFeeRule: boolean;
}

export interface BulkChargeScope {
  classId?: string;
  sectionId?: string;
  batchId?: string;
  academicYear?: string;
  studentIds?: string[];
}

export interface BulkLineDiscount {
  type: DiscountType;
  value: number;
}

export interface BulkChargeLineInput {
  headKey: FeeHeadKey;
  label: string;
  amount: number;
  /** One-time scholarship for the students in `scholarship.studentIds`. */
  discount?: BulkLineDiscount;
}

export interface CreateBulkChargeInput {
  scope: BulkChargeScope;
  charges: BulkChargeLineInput[];
  chargeDate?: string;
  notes?: string;
  scholarship?: { studentIds: string[]; reason?: string };
}

export interface BulkChargePreviewRow {
  admissionId: string;
  admissionNo: string;
  academicYear: string;
  classId: string;
  className: string | null;
  sectionId: string | null;
  sectionName: string | null;
  batchId: string | null;
  batchName: string | null;
  currentBalance: number;
  student: {
    id: string;
    fullname: string;
    username: string;
    phone: string;
  } | null;
}

export interface BulkChargePreviewResponse {
  admissions: BulkChargePreviewRow[];
  total: number;
}

export interface BulkChargeCreateResponse {
  batchReference: string;
  admissionsCharged: number;
  totalAmount: number;
  scholarshipStudents: number;
  totalScholarship: number;
  chargedAt: string;
  /** Pending year credits taken off this batch (fee setup off). */
  yearCreditApplied?: number;
}

export interface SchoolProfileInput {
  schoolName: string;
  schoolNamePrefix?: string;
  address?: string;
  phone?: string;
  email?: string;
  pan?: string;
  registrationNo?: string;
  logoUrl?: string;
  receiptPrefix: string;
  receiptFooter?: string;
  shortName?: string;
  establishedYear?: number | null;
  motto?: string;
  website?: string;
  secondaryPhone?: string;
  supportEmail?: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
  language?: string;
  calendarSystem?: CalendarSystem;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  gradingScale?: { min: number; grade: string; gpa: number }[] | null;
  isSchoolNameSetup?: boolean;
  isPanNumberSetup?: boolean;
  isRegistrationSetup?: boolean;
  _id?: string;
  id?: string;
}

export interface StudentAccountListItem {
  admissionId: string;
  admissionNo: string;
  academicYear: string;
  admissionDate: string;
  currentBalance: number;
  totalCharges: number;
  totalDiscounts: number;
  totalPaid: number;
  classId: string;
  className: string;
  sectionId?: string;
  sectionName?: string;
  batchId?: string;
  batchName?: string;
  student: {
    _id: string;
    fullname: string;
    phone: string;
    email?: string;
    username: string;
  };
}

export interface FeeRuleRecord {
  _id: string;
  classId:
    | string
    | {
        _id: string;
        name: string;
        grade?: string;
      };
  sectionId?:
    | string
    | {
        _id: string;
        name: string;
      };
  batchId?:
    | string
    | {
        _id: string;
        name: string;
        academicYear?: string;
      };
  academicYear?: string;
  admissionFee: number;
  heads: {
    headKey: FeeHeadKey;
    label: string;
    defaultAmount: number;
    billingFrequency: BillingFrequency;
    chargeMonth?: number;
    isOptional: boolean;
  }[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentBasicOption {
  _id: string;
  fullname: string;
  phone: string;
  email?: string;
  username: string;
}

export interface AdmissionCandidate {
  _id: string;
  fullname: string;
  phone: string;
  email?: string;
  username: string;
  isActive: boolean;
  academicYear?: string;
  classId?: string;
  className?: string;
  sectionId?: string;
  sectionName?: string;
  batchId?: string;
  batchName?: string;
  admissionNumber?: string;
  alreadyAdmitted?: boolean;
  admittedBatchName?: string;
}

export interface StudentAccountDetails {
  student: {
    _id: string;
    fullname: string;
    phone: string;
    email?: string;
    username: string;
    role: string;
  };
  admission: {
    _id: string;
    admissionNo: string;
    academicYear: string;
    batchId?: {
      _id: string;
      name: string;
    } | string;
    admissionDate: string;
    classId: {
      _id: string;
      name: string;
    } | string;
    sectionId?: {
      _id: string;
      name: string;
    } | string;
    admissionFee: number;
    totalCharges: number;
    totalDiscounts: number;
    totalPaid: number;
    currentBalance: number;
    notes?: string;
    documents: {
      name: string;
      url: string;
      type?: string;
      uploadedAt: string;
    }[];
  } | null;
  admissionsHistory?: {
    _id: string;
    admissionNo: string;
    academicYear: string;
    admissionDate: string;
    classId: {
      _id: string;
      name: string;
    } | string;
    sectionId?: {
      _id: string;
      name: string;
    } | string;
    currentBalance: number;
    status: string;
  }[];
  ledgerEntries: {
    _id: string;
    entryType: "charge" | "discount" | "payment" | "adjustment" | "refund";
    headKey: FeeHeadKey;
    description: string;
    amount: number;
    runningBalance: number;
    entryDate: string;
    receiptId?: string;
    metadata?: Record<string, unknown>;
  }[];
  receipts: {
    _id: string;
    id?: string;
    receiptNo: string;
    paymentDate: string;
    paymentMethod: ReceiptPaymentMethod;
    openingBalance: number;
    totalCharges: number;
    totalDiscounts: number;
    totalPayable: number;
    amountPaid: number;
    closingBalance: number;
    lineItems: {
      headKey: FeeHeadKey;
      label: string;
      amount: number;
      lineType: "charge" | "discount";
    }[];
    schoolSnapshot: {
      schoolName: string;
      schoolNamePrefix?: string;
      address?: string;
      phone?: string;
      email?: string;
      pan?: string;
      registrationNo?: string;
      logoUrl?: string;
      receiptFooter?: string;
    };
    notes?: string;
    isVoided?: boolean;
    voidedAt?: string;
    voidReason?: string;
  }[];
  resolvedFeeRule: {
    id: string;
    classId: string;
    sectionId?: string;
    batchId?: string;
    academicYear?: string;
    admissionFee: number;
    heads: {
      headKey: FeeHeadKey;
      label: string;
      defaultAmount: number;
      isOptional: boolean;
    }[];
  } | null;
  /** Server-derived period buckets + advance credit. Single source of truth. */
  balance: AccountBalance;
}

export interface StudentsListSummary {
  totalStudents: number;
  totalCharges: number;
  totalPaid: number;
  totalDiscounts: number;
  totalDue: number;
  cleared: number;
  collectionRate: number;
}

export interface StudentsListGroup {
  classId: string;
  className: string;
  sectionId?: string;
  sectionName?: string;
  batchId?: string;
  batchName?: string;
  students: number;
  charged: number;
  paid: number;
  discounts: number;
  due: number;
}

export interface StudentsListPagination {
  limit: number;
  offset: number;
  page: number;
  total: number;
  totalPages: number;
}

export interface StudentsListResponse {
  accounts: StudentAccountListItem[];
  students: StudentBasicOption[];
  totalAccounts: number;
  totalStudents: number;
  summary: StudentsListSummary;
  byClass: StudentsListGroup[];
  pagination: StudentsListPagination;
}

export interface AdmissionCreateResponse {
  admission: {
    _id: string;
    admissionNo: string;
    currentBalance: number;
  };
  createdReceipt: ReceiptData | null;
  /** Scholarship discounts the server applied to the admission bucket. */
  scholarshipDiscounts: AdmissionFeeLine[];
  student: {
    id: string;
    fullname: string;
    username: string;
    phone: string;
    email?: string;
  };
  generatedPassword?: string;
}

// --- Bulk direct-admission import ("Direct Admission / Existing Students") --
export interface BulkDirectAdmissionRow {
  rowNumber: number;
  admissionDate?: string;
  outstandingBalance?: string;
  [key: string]: string | number | undefined;
}

export interface BulkDirectAdmissionRowResult {
  rowNumber: number;
  valid: boolean;
  errors: Array<{
    field: string;
    message: string;
    code?: "MISSING_ACADEMIC_YEAR" | "MISSING_BATCH" | "MISSING_CLASS" | "MISSING_SECTION";
  }>;
  preview: Record<string, string | null>;
}

export interface BulkDirectAdmissionValidateResponse {
  results: BulkDirectAdmissionRowResult[];
  summary: { total: number; valid: number; invalid: number };
  missingHierarchy: MissingHierarchyDiff;
}

export interface BulkDirectAdmissionOutcome {
  rowNumber: number;
  status: "success" | "failed";
  studentUserId?: string;
  admissionId?: string;
  username?: string;
  password?: string;
  autoGenerated?: boolean;
  error?: string;
}

export interface BulkDirectAdmissionCommitResponse {
  batchId: string;
  processed: number;
  remaining: number;
  succeeded: number;
  failed: number;
  outcomes: BulkDirectAdmissionOutcome[];
}

// --- Outstanding balances report (read-only) ---
export interface BalanceAdjustmentScope {
  classId: string;
  sectionId?: string;
  batchId?: string;
  academicYear?: string;
}

export interface BalanceRosterRow {
  admissionId: string;
  admissionNo: string;
  studentId: string;
  fullname: string;
  className: string | null;
  sectionName: string | null;
  batchName: string | null;
  /** Recorded at migration. */
  openingBalance: number;
  /** Owed now; negative is advance credit. */
  totalOutstanding: number;
  /** "Full Name (ADM-...)". */
  studentToken: string;
}

export interface BalanceRosterResponse {
  rows: BalanceRosterRow[];
  total: number;
}

export interface ReceiptData {
  _id: string;
  id?: string;
  receiptNo: string;
  paymentDate: string;
  paymentMethod: ReceiptPaymentMethod;
  openingBalance: number;
  totalCharges: number;
  totalDiscounts: number;
  totalPayable: number;
  amountPaid: number;
  closingBalance: number;
  lineItems: {
    headKey: FeeHeadKey;
    label: string;
    amount: number;
    lineType: "charge" | "discount";
  }[];
  schoolSnapshot: {
    schoolName: string;
    schoolNamePrefix?: string;
    address?: string;
    phone?: string;
    email?: string;
    pan?: string;
    registrationNo?: string;
    logoUrl?: string;
    receiptFooter?: string;
  };
  notes?: string;
  isVoided?: boolean;
  voidedAt?: string;
  voidReason?: string;
}

export interface CollectionRecordResponse {
  admission: {
    _id: string;
    admissionNo: string;
    currentBalance: number;
  };
  createdReceipt: ReceiptData | null;
}

export interface VoidCollectionResponse {
  admission: {
    id: string;
    admissionNo: string;
    currentBalance: number;
  };
  receiptNo: string;
}

class AccountingApi {
  async getFeeRules(filters?: {
    classId?: string;
    sectionId?: string;
    batchId?: string;
    academicYear?: string;
  }) {
    const params = new URLSearchParams();

    if (filters?.classId) params.set("classId", filters.classId);
    if (filters?.sectionId) params.set("sectionId", filters.sectionId);
    if (filters?.batchId) params.set("batchId", filters.batchId);
    if (filters?.academicYear) params.set("academicYear", filters.academicYear);

    const query = params.toString();

    return apiClient.get<{ rules: FeeRuleRecord[]; total: number }>(
      `/accounting/fee-rules${query ? `?${query}` : ""}`
    );
  }

  async resolveFeeRule(payload: {
    classId: string;
    sectionId?: string;
    batchId?: string;
    academicYear?: string;
  }) {
    const params = new URLSearchParams({
      resolve: "true",
      classId: payload.classId,
    });

    if (payload.sectionId) params.set("sectionId", payload.sectionId);
    if (payload.batchId) params.set("batchId", payload.batchId);
    if (payload.academicYear) params.set("academicYear", payload.academicYear);

    return apiClient.get<StudentAccountDetails["resolvedFeeRule"]>(
      `/accounting/fee-rules?${params.toString()}`
    );
  }

  async createFeeRule(data: FeeRuleInput) {
    return apiClient.post("/accounting/fee-rules", data);
  }

  async updateFeeRule(ruleId: string, data: Partial<FeeRuleInput>) {
    return apiClient.put(`/accounting/fee-rules/${ruleId}`, data);
  }

  async createAdmission(data: AdmissionInput) {
    return apiClient.post<AdmissionCreateResponse>("/accounting/admissions", data);
  }

  async validateBulkDirectAdmissions(rows: BulkDirectAdmissionRow[]) {
    return apiClient.post<BulkDirectAdmissionValidateResponse>(
      "/accounting/bulk-admissions/validate",
      { rows },
    );
  }

  async commitBulkDirectAdmissions(
    rows: BulkDirectAdmissionRow[],
    cursor: number,
    pageSize: number,
  ) {
    return apiClient.post<BulkDirectAdmissionCommitResponse>(
      "/accounting/bulk-admissions/commit",
      { rows, cursor, pageSize },
    );
  }

  async getBulkAdmissionImportStatus(batchId: string) {
    return apiClient.get<BulkDirectAdmissionCommitResponse>(
      `/accounting/bulk-admissions/${batchId}`,
    );
  }

  async previewBalanceAdjustmentScope(scope: BalanceAdjustmentScope) {
    return apiClient.post<BalanceRosterResponse>("/accounting/balance-updates/preview", scope);
  }

  async recordCollection(data: CollectionInput) {
    return apiClient.post<CollectionRecordResponse>("/accounting/collections", data);
  }

  async voidCollection(receiptId: string, reason?: string) {
    return apiClient.post<VoidCollectionResponse>(
      `/accounting/receipts/${receiptId}/void`,
      { reason },
    );
  }

  async previewBulkCharge(scope: BulkChargeScope) {
    return apiClient.post<BulkChargePreviewResponse>(
      "/accounting/bulk-charges/preview",
      scope
    );
  }

  async createBulkCharge(data: CreateBulkChargeInput) {
    return apiClient.post<BulkChargeCreateResponse>("/accounting/bulk-charges", data);
  }

  async listStudents(filters?: {
    search?: string;
    classId?: string;
    sectionId?: string;
    batchId?: string;
    limit?: number;
    offset?: number;
    page?: number;
    dueOnly?: boolean;
  }) {
    const params = new URLSearchParams();

    if (filters?.search) params.set("search", filters.search);
    if (filters?.classId) params.set("classId", filters.classId);
    if (filters?.sectionId) params.set("sectionId", filters.sectionId);
    if (filters?.batchId) params.set("batchId", filters.batchId);
    if (filters?.limit !== undefined) params.set("limit", String(filters.limit));
    if (filters?.offset !== undefined) params.set("offset", String(filters.offset));
    if (filters?.page !== undefined) params.set("page", String(filters.page));
    if (filters?.dueOnly) params.set("dueOnly", "true");

    const query = params.toString();

    return apiClient.get<StudentsListResponse>(
      `/accounting/students${query ? `?${query}` : ""}`
    );
  }

  // Fiscal-year-scoped twin of listStudents' summary — omit fiscalYearId for
  // the same all-time totals listStudents already returns, or pass one to
  // scope to entries actually posted in that fiscal year.
  async getFeeCollectionSummary(filters?: { fiscalYearId?: string }) {
    const params = new URLSearchParams();
    if (filters?.fiscalYearId) params.set("fiscalYearId", filters.fiscalYearId);

    const query = params.toString();
    return apiClient.get<StudentsListSummary>(
      `/accounting/reports/fee-collection-summary${query ? `?${query}` : ""}`
    );
  }

  async listAdmissionCandidates(
    search?: string,
    options?: { pendingOnly?: boolean; academicYear?: string },
  ) {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (options?.pendingOnly) params.set("pendingOnly", "true");
    if (options?.academicYear) params.set("academicYear", options.academicYear);

    const query = params.toString();
    return apiClient.get<AdmissionCandidate[]>(
      `/accounting/admission-candidates${query ? `?${query}` : ""}`
    );
  }

  async getStudentAccount(studentId: string) {
    return apiClient.get<StudentAccountDetails>(
      `/accounting/students/${studentId}/account`
    );
  }

  async getSchoolProfile() {
    return apiClient.get<SchoolProfileInput & { _id?: string }>(
      "/accounting/school-settings"
    );
  }

  async updateSchoolProfile(data: SchoolProfileInput) {
    return apiClient.put("/accounting/school-settings", data);
  }

  // ── Scholarship schemes ──────────────────────────────────────────────────

  async listScholarshipSchemes(activeOnly = false) {
    const query = activeOnly ? "?activeOnly=true" : "";
    return apiClient.get<{ schemes: ScholarshipScheme[] }>(
      `/accounting/scholarship-schemes${query}`
    );
  }

  async createScholarshipScheme(data: ScholarshipSchemeInput) {
    return apiClient.post<{ scheme: ScholarshipScheme }>(
      "/accounting/scholarship-schemes",
      data
    );
  }

  async updateScholarshipScheme(schemeId: string, data: Partial<ScholarshipSchemeInput>) {
    return apiClient.put<{ scheme: ScholarshipScheme }>(
      `/accounting/scholarship-schemes/${schemeId}`,
      data
    );
  }

  async deleteScholarshipScheme(schemeId: string) {
    return apiClient.delete<{ deleted: boolean }>(
      `/accounting/scholarship-schemes/${schemeId}`
    );
  }

  // ── Student scholarships ─────────────────────────────────────────────────

  async listStudentScholarships(studentId: string) {
    return apiClient.get<{ scholarships: StudentScholarship[] }>(
      `/accounting/students/${studentId}/scholarships`
    );
  }

  async awardScholarship(studentId: string, data: AwardScholarshipInput) {
    return apiClient.post<{ scholarship: StudentScholarship }>(
      `/accounting/students/${studentId}/scholarships`,
      data
    );
  }

  async getStudentBillingCycles(studentId: string) {
    return apiClient.get<StudentBillingCycles>(`/accounting/students/${studentId}/billing-cycles`);
  }

  // ── Fee structure: course sessions, fee heads, fee settings ─────────────

  async listCourseSessions(academicYearId?: string) {
    const query = academicYearId ? `?academicYearId=${encodeURIComponent(academicYearId)}` : "";
    return apiClient.get<CourseSessions>(`/accounting/course-sessions${query}`);
  }

  async saveCourseSession(courseId: string, data: CourseSessionInput) {
    return apiClient.put<{ courseId: string; changed: boolean }>(
      `/accounting/course-sessions/${courseId}`,
      data
    );
  }

  async listFeeHeads(activeOnly = false) {
    return apiClient.get<FeeHead[]>(`/accounting/fee-heads${activeOnly ? "?active=true" : ""}`);
  }

  async createFeeHead(data: { label: string; key?: string }) {
    return apiClient.post<FeeHead>("/accounting/fee-heads", data);
  }

  async updateFeeHead(headId: string, data: { label?: string; isActive?: boolean }) {
    return apiClient.put<FeeHead>(`/accounting/fee-heads/${headId}`, data);
  }

  async getFeeSettings() {
    return apiClient.get<FeeSettings>("/accounting/fee-settings");
  }

  async updateFeeSettings(data: Partial<FeeSettings>) {
    return apiClient.put<FeeSettings>("/accounting/fee-settings", data);
  }

  // ── Installments, credit notes, refunds ──────────────────────────────────

  async getStudentInstallments(studentId: string) {
    return apiClient.get<StudentInstallments>(`/accounting/students/${studentId}/installments`);
  }

  async listOverdueInstallments(classId?: string) {
    const query = classId ? `?classId=${encodeURIComponent(classId)}` : "";
    return apiClient.get<OverdueInstallment[]>(`/accounting/installments/overdue${query}`);
  }

  async listCreditNotes(studentId: string) {
    return apiClient.get<CreditNote[]>(`/accounting/students/${studentId}/credit-notes`);
  }

  async listCreditablePeriods(studentId: string) {
    return apiClient.get<CreditablePeriod[]>(`/accounting/students/${studentId}/credit-notes/creditable`);
  }

  async issueCreditNote(studentId: string, data: IssueCreditNoteInput) {
    return apiClient.post<CreditNote>(`/accounting/students/${studentId}/credit-notes`, data);
  }

  async listRefunds(studentId: string) {
    return apiClient.get<FeeRefund[]>(`/accounting/students/${studentId}/refunds`);
  }

  async refundAdvance(studentId: string, data: RefundAdvanceInput) {
    return apiClient.post<FeeRefund>(`/accounting/students/${studentId}/refunds`, data);
  }

  async previewScholarship(studentId: string, data: AwardScholarshipInput) {
    return apiClient.post<{ preview: ScholarshipPreview }>(
      `/accounting/students/${studentId}/scholarships/preview`,
      data
    );
  }

  async previewAdmissionScholarships(studentId: string, data: AdmissionScholarshipPreviewInput) {
    return apiClient.post<{ lines: AdmissionFeeLine[] }>(
      `/accounting/students/${studentId}/admission-scholarships/preview`,
      data
    );
  }

  async updateScholarshipDates(
    studentId: string,
    scholarshipId: string,
    data: UpdateScholarshipDatesInput
  ) {
    return apiClient.put<{ scholarship: StudentScholarship }>(
      `/accounting/students/${studentId}/scholarships/${scholarshipId}/dates`,
      data
    );
  }

  async revokeScholarship(
    studentId: string,
    scholarshipId: string,
    revokeReason?: string,
    reverseBilledFrom?: string
  ) {
    return apiClient.put<{ scholarship: StudentScholarship }>(
      `/accounting/students/${studentId}/scholarships/${scholarshipId}/revoke`,
      { revokeReason, reverseBilledFrom }
    );
  }

  // ── Monthly billing ──────────────────────────────────────────────────────

  async runMonthlyBilling(billingMonth?: string) {
    return apiClient.post<MonthlyBillingResult>(
      "/accounting/monthly-billing/run",
      billingMonth ? { billingMonth } : {}
    );
  }

  async listBillingRuns(month?: string) {
    const query = month ? `?month=${encodeURIComponent(month)}` : "";
    return apiClient.get<{ runs: MonthlyBillingRun[]; total: number }>(
      `/accounting/monthly-billing/runs${query}`
    );
  }

  async getStudentProFormaInvoice(studentId: string, billingMonth: string) {
    return apiClient.get<ProFormaInvoiceData>(
      `/accounting/students/${studentId}/proforma-invoice?billingMonth=${encodeURIComponent(billingMonth)}`
    );
  }

  async getClassProFormaInvoices(classId: string, billingMonth: string, sectionId?: string) {
    const params = new URLSearchParams({ classId, billingMonth });
    if (sectionId) params.set("sectionId", sectionId);
    return apiClient.get<{ invoices: ProFormaInvoiceData[]; total: number }>(
      `/accounting/proforma-invoices?${params.toString()}`
    );
  }

  async getAnnualStatement(studentId: string) {
    return apiClient.get<AnnualStatementData>(
      `/accounting/students/${studentId}/annual-statement`
    );
  }

  async previewPromoteStudents(data: PromoteStudentsInput) {
    return apiClient.post<PreviewPromoteResponse>("/accounting/promotions/preview", data);
  }

  async promoteStudents(data: PromoteStudentsInput) {
    return apiClient.post<PromoteStudentsResponse>("/accounting/promotions", data);
  }

  async reversePromotion(studentId: string) {
    return apiClient.post<ReversePromotionResponse>(
      `/accounting/promotions/${studentId}/reverse`,
      {}
    );
  }

  // ── Dharauti (student security deposit) ────────────────────────────────

  async getDharautiSummary(studentUserId: string) {
    return apiClient.get<DharautiStudentSummary>(
      `/accounting/dharauti/students/${studentUserId}`
    );
  }

  async depositDharauti(data: DepositDharautiInput) {
    return apiClient.post<DharautiActionResult>("/accounting/dharauti/deposit", data);
  }

  async settleDharauti(data: SettleDharautiInput) {
    return apiClient.post<DharautiActionResult>("/accounting/dharauti/settle", data);
  }

  async forfeitDharauti(data: ForfeitDharautiInput) {
    return apiClient.post<DharautiActionResult>("/accounting/dharauti/forfeit", data);
  }

  async refundDharauti(data: RefundDharautiInput) {
    return apiClient.post<DharautiActionResult>("/accounting/dharauti/refund", data);
  }

  async voidDharautiTransaction(transactionId: string, reason?: string) {
    return apiClient.post<DharautiActionResult>(
      `/accounting/dharauti/transactions/${transactionId}/void`,
      { reason }
    );
  }

  async getDharautiReport(filters?: {
    classId?: string;
    sectionId?: string;
    batchId?: string;
  }) {
    const params = new URLSearchParams();
    if (filters?.classId) params.set("classId", filters.classId);
    if (filters?.sectionId) params.set("sectionId", filters.sectionId);
    if (filters?.batchId) params.set("batchId", filters.batchId);
    const query = params.toString();
    return apiClient.get<DharautiReport>(
      `/accounting/dharauti/report${query ? `?${query}` : ""}`
    );
  }
}

export const accountingApi = new AccountingApi();

// ── Dharauti types ──────────────────────────────────────────────────────────

export type DharautiTransactionType =
  | "deposit"
  | "settlement"
  | "forfeiture"
  | "refund"
  | "void"
  | "reversal";

export interface DharautiTransaction {
  id: string;
  studentUserId: string;
  type: DharautiTransactionType;
  amount: number;
  runningBalance: number;
  paymentMethod?: ReceiptPaymentMethod | null;
  description?: string | null;
  journalEntryId?: string | null;
  isVoided: boolean;
  voidedAt?: string | null;
  voidReason?: string | null;
  createdAt: string;
}

export interface DharautiStudentSummary {
  studentUserId: string;
  balance: number;
  transactions: DharautiTransaction[];
}

export interface DharautiActionResult {
  transaction: DharautiTransaction;
  balance: number;
  admission?: { id: string; currentBalance: number };
}

export interface DharautiReportGroup {
  classId: string | null;
  className: string | null;
  sectionId: string | null;
  sectionName: string | null;
  batchId: string | null;
  batchName: string | null;
  students: { studentUserId: string; fullname: string; balance: number }[];
  subtotal: number;
}

export interface DharautiReport {
  groups: DharautiReportGroup[];
  totalBalance: number;
  totalStudents: number;
}

export interface DepositDharautiInput {
  studentUserId: string;
  amount: number;
  paymentMethod?: ReceiptPaymentMethod;
  notes?: string;
}

export interface SettleDharautiInput {
  studentUserId: string;
  amount: number;
  notes?: string;
}

export interface ForfeitDharautiInput {
  studentUserId: string;
  amount: number;
  reason?: string;
}

export interface RefundDharautiInput {
  studentUserId: string;
  amount: number;
  paymentMethod?: ReceiptPaymentMethod;
  notes?: string;
}

// ── Scholarship types ──────────────────────────────────────────────────────────

export type DiscountType = "PERCENTAGE" | "FLAT_AMOUNT";
export type ScholarshipStatus = "ACTIVE" | "REVOKED" | "EXPIRED" | "CONSUMED";
/** TERM / CUSTOM only appear on older awards. */
export type ScholarshipDuration =
  | "FULL_PROGRAM"
  | "ACADEMIC_YEAR"
  | "BILLING_CYCLES"
  | "TERM"
  | "CUSTOM"
  | "ONE_TIME";
export type AwardableDuration = Exclude<ScholarshipDuration, "TERM" | "CUSTOM">;

// ── Course sessions & billing cycles ──────────────────────────────────────────

export type BillingCycle = "MONTHLY" | "QUARTERLY" | "HALF_YEARLY" | "YEARLY" | "SEMESTER";

/** Inclusive range of "YYYY-MM" months. */
export interface MonthRange {
  start: string;
  end: string;
}

export interface CourseSession {
  courseId: string;
  title: string;
  defaultCycle: BillingCycle;
  cycle: BillingCycle;
  startDate: string;
  endDate: string;
  startMonth: string;
  endMonth: string;
  semesters: MonthRange[];
  /** False when the session still follows the academic year and course default. */
  isCustom: boolean;
  /** True once the course has been billed in this academic year. */
  locked: boolean;
}

export interface CourseSessions {
  academicYear: { id: string; title: string; startDate: string; endDate: string } | null;
  courses: CourseSession[];
}

export interface CourseSessionInput {
  academicYearId?: string;
  cycle: BillingCycle;
  startDate: string;
  endDate: string;
  semesters?: MonthRange[];
}

export interface StudentBillingCycles {
  cycle: BillingCycle;
  noun: string;
  /** Start month of the cycle holding today. */
  current: string;
  sessionStart: string | null;
  sessionEnd: string | null;
  options: { start: string; end: string; label: string }[];
}

// ── Fee heads & settings ──────────────────────────────────────────────────────

export interface FeeHead {
  id: string;
  key: FeeHeadKey;
  label: string;
  isSystem: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface FeeSettings {
  /** Days after a bill period starts before it is overdue. */
  feeDueDays: number;
  creditNotePrefix: string;
  refundPrefix: string;
}

// ── Installments, credit notes, refunds ───────────────────────────────────────

export type InstallmentStatus = "UPCOMING" | "DUE" | "OVERDUE" | "PARTIAL" | "PAID" | "WAIVED";

export interface InstallmentLine {
  headKey: FeeHeadKey;
  label: string;
  amount: number;
}

export interface Installment {
  id: string;
  period: string;
  coverageEnd: string;
  label: string;
  months: number;
  dueDate: string;
  status: InstallmentStatus;
  grossAmount: number;
  discountAmount: number;
  netAmount: number;
  paidAmount: number;
  dueAmount: number;
  lines: { charges: InstallmentLine[]; discounts: InstallmentLine[] };
}

export interface StudentInstallments {
  admission: { id: string; admissionNo: string; academicYear: string; status: string } | null;
  installments: Installment[];
  totals: { scheduled: number; paid: number; due: number; overdue: number; upcoming: number } | null;
}

export interface OverdueInstallment {
  installmentId: string;
  admissionId: string;
  admissionNo: string;
  classId: string;
  sectionId: string | null;
  studentUserId: string;
  studentName: string;
  period: string;
  label: string;
  dueDate: string;
  dueAmount: number;
  daysOverdue: number;
}

export interface CreditNote {
  id: string;
  creditNoteNo: string;
  admissionId: string;
  admissionNo?: string;
  studentUserId: string;
  studentName?: string;
  kind: "AUTO" | "MANUAL";
  reason: string;
  amount: number;
  lines: { period: string; headKey: string; label: string; amount: number }[];
  createdAt: string;
}

/** A billed period and what is still creditable per fee head. */
export interface CreditablePeriod {
  period: string;
  label: string;
  heads: { headKey: FeeHeadKey; label: string; amount: number }[];
}

export interface IssueCreditNoteInput {
  period: string;
  lines: { headKey: FeeHeadKey; amount: number }[];
  reason: string;
}

export interface FeeRefund {
  id: string;
  refundNo: string;
  admissionId: string;
  admissionNo?: string;
  studentUserId: string;
  studentName?: string;
  amount: number;
  paymentMethod: string;
  reference?: string | null;
  reason: string;
  createdAt: string;
}

export interface RefundAdvanceInput {
  amount: number;
  paymentMethod: string;
  reference?: string;
  reason: string;
}

/** Billed periods a scholarship touches: all, unpaid ones only, or none. */
export type ScholarshipApplyFrom = "RETROACTIVE" | "UNPAID_ONLY" | "NEXT_BILL";

export interface ScholarshipScheme {
  id: string;
  name: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  targetHeads: string[];
  defaultDuration: ScholarshipDuration;
  isActive: boolean;
  /** Times awarded; discount type, value and heads are locked once > 0. */
  awardCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ScholarshipSchemeInput {
  name: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  targetHeads: string[];
  defaultDuration?: AwardableDuration;
  isActive?: boolean;
}

export interface StudentScholarship {
  id: string;
  studentId: string;
  schemeId: string;
  scheme?: ScholarshipScheme;
  validFrom: string;
  validUntil?: string | null;
  durationType: ScholarshipDuration;
  academicYearId?: string | null;
  termId?: string | null;
  applyFrom: ScholarshipApplyFrom;
  oneTimePeriod?: string | null;
  appliedAmount: number;
  consumedAt?: string | null;
  retroactiveApplied?: number;
  status: ScholarshipStatus;
  approvedBy: string;
  remarks?: string | null;
  revokedAt?: string | null;
  revokedBy?: string | null;
  revokeReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AwardScholarshipInput {
  schemeId: string;
  durationType?: AwardableDuration;
  academicYearId?: string;
  /** BILLING_CYCLES: first cycle (any month in it) and how many cycles. */
  cycleStart?: string;
  cycleCount?: number;
  validFrom?: string;
  validUntil?: string | null;
  oneTimePeriod?: string | null;
  applyFrom?: ScholarshipApplyFrom;
  remarks?: string;
}

export interface UpdateScholarshipDatesInput {
  validFrom?: string;
  validUntil?: string | null;
  applyFrom?: ScholarshipApplyFrom;
}

export interface AdmissionFeeLine {
  headKey: FeeHeadKey;
  label: string;
  amount: number;
}

export interface AdmissionScholarshipPreviewInput {
  admissionDate?: string;
  academicYear?: string;
  charges: AdmissionFeeLine[];
  discounts: AdmissionFeeLine[];
}

export interface ScholarshipPreview {
  durationType: ScholarshipDuration;
  validFrom: string;
  validUntil: string | null;
  oneTimePeriod: string | null;
  academicYearId?: string | null;
  applyFrom: ScholarshipApplyFrom;
  /** Set when fee setup is off: the flat credit and what waits for later bulk charges. */
  yearCredit?: { amount: number; pending: number } | null;
  retroactive: {
    total: number;
    /** Paid cash moved to advance credit (an automatic credit note is issued). */
    creditNoteAmount: number;
    periods: { period: string; amount: number; released: number }[];
  };
}

// ── Monthly billing ──────────────────────────────────────────────────────────

export interface MonthlyBillingRun {
  id: string;
  admissionId: string;
  studentUserId: string;
  billingMonth: string;
  status: "success" | "skipped" | "failed";
  amount: number;
  journalEntryId?: string | null;
  errorMessage?: string | null;
  runAt: string;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyBillingResult {
  billingMonth: string;
  totalAdmissions: number;
  successCount: number;
  skippedCount: number;
  failedCount: number;
  alreadyBilledCount: number;
  totalBilled: number;
  runAt: string;
}

export interface ProFormaInvoiceLine {
  headKey: string;
  label: string;
  amount: number;
}

export interface ProFormaInvoiceData {
  school: {
    schoolName: string;
    schoolNamePrefix?: string;
    address: string;
    phone: string;
    email: string;
    pan: string;
    registrationNo: string;
    logoUrl: string;
  };
  student: {
    id: string;
    fullname: string;
    username: string;
    phone: string;
    admissionNo: string;
    className: string;
    sectionName: string;
    rollNumber: string;
    guardianName: string;
    guardianPhone: string;
  };
  /** Bill bucket: the first month of the student's billing cycle. */
  billingMonth: string;
  /** e.g. "Apr 2026" or "Apr–Jun 2026". */
  periodLabel: string;
  previousArrears: number;
  currentCharges: ProFormaInvoiceLine[];
  currentDiscounts: ProFormaInvoiceLine[];
  currentPayments: ProFormaInvoiceLine[];
  totalCharges: number;
  totalDeductions: number;
  totalPayable: number;
}

export interface AnnualStatementData {
  school: ProFormaInvoiceData["school"];
  student: ProFormaInvoiceData["student"];
  academicYear: string;
  buckets: LedgerBucketView[];
  advanceCredit: number;
  currentBalance: number;
  summary: {
    totalCharges: number;
    totalDiscounts: number;
    totalPaid: number;
    totalDue: number;
    advanceCredit: number;
    currentBalance: number;
  };
}
