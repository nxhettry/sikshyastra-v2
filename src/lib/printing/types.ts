/** All printable components are pure presentation. Resolve/validate tenant data BEFORE passing props. */
export type PaperSize = 'A4' | 'A5';
export type Orientation = 'portrait' | 'landscape';
export type Variant = 'modern' | 'classic' | 'minimal' | 'compact' | 'premium';
export type PrintKind = 'feeBill' | 'classRoutine' | 'examRoutine' | 'admitCard' | 'admitCardBatch' | 'reportCard' | 'reportCardBatch';

/** A part of a printed document the user can hide. See options.ts for which parts each kind offers. */
export type PrintPartKey =
  | 'logo' | 'motto' | 'contact' | 'footer' | 'signature'
  | 'schedule' | 'rollNo' | 'photo' | 'instructions' | 'symbolNo'
  | 'feeTable' | 'totals' | 'paymentMethod' | 'pan'
  | 'teacher' | 'room'
  | 'subjectCode' | 'passMarks' | 'theoryPractical' | 'grade' | 'gpa' | 'rank' | 'attendance' | 'remarks';
/** Absent key = part is shown; only an explicit `false` hides it. */
export type PrintOptions = Partial<Record<PrintPartKey, boolean>>;

/** Selected display fields from Prisma School. logoUrl is a tenant-supplied Cloudflare/other public URL. */
export type SchoolBrand = {
  schoolName: string;
  schoolNamePrefix?: string | null;
  logoUrl?: string | null;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  motto?: string | null;
  registrationNo?: string | null;
  pan?: string | null;
  receiptFooter?: string | null;
  currency?: string | null;
};

/** Flatten User, StudentProfile and resolved enrollment/class/section labels in the caller. */
export type StudentPrint = {
  fullname: string;
  admissionNumber?: string | null;
  rollNumber?: string | null;
  photoUrl?: string | null;
  classLabel: string;
  sectionLabel?: string | null;
  batchLabel?: string | null;
  academicYear?: string | null;
  termLabel?: string | null;
};

export type FeeLine = { label: string; amount: number; discount?: number; period?: string | null };
/**
 * Receipt: values originate from AccountingReceipt. Do not calculate/adjust monetary values in templates.
 * Demand: caller resolves the issued demand from its own accounting service; Prisma schema has no FeeBill model.
 * AccountingReceipt.lineItems is Json: normalize it to FeeLine[] upstream.
 */
export type FeeBillData = {
  school: SchoolBrand;
  student: StudentPrint;
  documentMode: 'receipt' | 'demand';
  referenceNo?: string | null; // receiptNo for receipt, optional caller-generated demand reference
  issuedAt: string; // formatted by caller according to school timezone / calendar
  period?: string | null;
  paymentMethod?: string | null;
  lines: FeeLine[];
  openingBalance: number;
  totalCharges: number;
  totalDiscounts: number;
  totalPayable: number;
  amountPaid: number;
  closingBalance: number;
  notes?: string | null;
  isVoided?: boolean;
};

export type RoutineCell = { subject?: string | null; teacher?: string | null; room?: string | null; notes?: string | null };
export type RoutineSlotPrint = {
  id: string; label: string; startTime: string; endTime: string;
  isBreak: boolean; breakType?: string | null;
  days: Record<string, RoutineCell | undefined>;
};
/** RoutineSlot orderIndex is sorted upstream; supplied days are already normalized dayOfWeek values. */
export type ClassRoutineData = {
  school: SchoolBrand; classLabel: string; sectionLabel?: string | null;
  academicYear: string; termLabel?: string | null;
  effectiveFrom?: string | null; notes?: string | null;
  days: string[]; rows: RoutineSlotPrint[];
};

/** examDate is String in ExamSchedule. Caller formats it explicitly; template must not parse it. */
export type ExamRowPrint = {
  id: string; date: string; day?: string | null; subject: string;
  startTime?: string | null; endTime?: string | null; room?: string | null;
};
export type ExamRoutineData = {
  school: SchoolBrand; examTitle: string; examType?: string | null;
  academicYear: string; termLabel?: string | null;
  classLabel: string; sectionLabel?: string | null;
  rows: ExamRowPrint[]; instructions?: string[];
};

export type AdmitCardData = {
  school: SchoolBrand; student: StudentPrint; examTitle: string;
  examType?: string | null; symbolNo?: string | null; // only from an already issued SymbolNumber.symbolNo
  examRows?: ExamRowPrint[]; instructions?: string[];
  issueDate?: string | null;
};

/** One admit card per student, sharing the same exam/school/schedule — printed 2-up per A4 portrait sheet, 1-up otherwise. */
export type AdmitCardBatchData = {
  school: SchoolBrand; examTitle: string; examType?: string | null;
  examRows?: ExamRowPrint[]; instructions?: string[]; issueDate?: string | null;
  cards: { student: StudentPrint; symbolNo?: string | null }[];
};

/** One row of a report card marks table. Caller resolves names/codes/grades — template never computes. */
export type ReportCardSubject = {
  id: string; name: string; code?: string | null;
  fullMarks: number | null; passMarks: number | null;
  theoryMarks: number | null; practicalMarks: number | null;
  obtained: number | null; grade?: string | null; gradePoint?: number | null;
  passStatus?: string | null; isAbsent?: boolean;
  remarks?: string | null; attendanceStatus?: string | null;
};

export type ReportCardData = {
  school: SchoolBrand; student: StudentPrint; examTitle: string;
  examType?: string | null; academicYear: string;
  examPeriod?: string | null; classLabel: string;
  symbolNo?: string | null;
  subjects: ReportCardSubject[];
  totalObtained: number; totalFull: number;
  percentage: number | null; gpa: number | null;
  overallGrade?: string | null; result: string;
  rank?: number | null; attendanceSummary?: string | null;
  remarks?: string | null; instructions?: string[];
  generatedOn?: string | null;
};

/** Whole-class report card batch — one full page per student. */
export type ReportCardBatchData = {
  school: SchoolBrand; examTitle: string; examType?: string | null;
  academicYear: string; examPeriod?: string | null; classLabel: string;
  instructions?: string[]; generatedOn?: string | null;
  cards: ReportCardData[];
};

export type TemplateProps<T> = {
  data: T;
  paperSize?: PaperSize;
  orientation?: Orientation;
  options?: PrintOptions;
};

/** Class-wide marks ledger for one exam, exported as print/PDF/Excel. All values are pre-formatted by the mapper. */
export type TablePaper = 'A4' | 'A3';
export type GradesheetPaper = TablePaper;
export type GradesheetSubject = { id: string; name: string; code?: string | null; fullMarks: number | null };
export type GradesheetRow = {
  id: string; rank: number | null; roll: string; name: string;
  /** One entry per subject, aligned with GradesheetData.subjects: a number, 'ABS', or null when not entered. */
  marks: (number | 'ABS' | null)[];
  totalObtained: number; totalFull: number; percentage: number | null;
  gpa: number; grade: string | null; result: string;
};
export type GradesheetSummary = {
  students: number; passed: number; failed: number; absent: number; incomplete: number;
  passPercentage: number | null; averagePercentage: number | null; highestTotal: number | null;
  /** Per-subject mean of entered, non-absent marks, aligned with subjects. */
  subjectAverages: (number | null)[];
  averageTotal: number | null;
};
export type GradesheetData = {
  school: SchoolBrand; examTitle: string; academicYear: string; classLabel: string;
  examPeriod?: string | null; generatedOn: string;
  subjects: GradesheetSubject[]; rows: GradesheetRow[]; summary: GradesheetSummary;
};

/** One subject's marks for one class/section, used to verify entries before results are published. */
export type MarksSheetRow = {
  id: string; symbolNo: string | null; name: string; roll: string | null;
  theory: number | null; practical: number | null; total: number | null; isAbsent: boolean;
};
export type MarksSheetSummary = {
  students: number; entered: number; notEntered: number; absent: number;
  highest: number | null; lowest: number | null; average: number | null;
};
export type MarksSheetData = {
  school: SchoolBrand; examTitle: string; academicYear?: string | null;
  classLabel: string; subjectLabel: string;
  fullMarks: number | null; passMarks: number | null; generatedOn: string;
  rows: MarksSheetRow[]; summary: MarksSheetSummary;
};
