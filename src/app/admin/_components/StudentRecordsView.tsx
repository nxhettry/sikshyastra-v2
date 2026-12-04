"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Bus,
  CalendarDays,
  ChevronDown,
  FileStack,
  FolderUp,
  GraduationCap,
  HeartPulse,
  History,
  KeyRound,
  Loader2,
  Plus,
  Search,
  Shield,
  Sparkles,
  UserRound,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import {
  studentRecordsApi,
  type CreateStudentRecordInput,
  type OptionalSubjectEnrollment,
  type StudentDocumentInput,
  type StudentGuardianInput,
  type StudentRecordDetail,
  type StudentRecordListItem,
  type StudentRecordStudentInput,
  type StudentTimelineEntryInput,
  type UpdateStudentRecordInput,
} from "@/service/student-records/api";
import { subjectApi } from "@/service/subject/api";
import { guardiansApi, type GuardianProfile } from "@/service/guardians/api";
import {
  accountingApi,
  type ScholarshipScheme,
} from "@/service/accounting/api";
import { transportApi } from "@/service/transport/api";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import { useBatches, useCreateBatch } from "@/hooks/useBatch";
import { useCourses } from "@/hooks/useCourses";
import { useClasses } from "@/hooks/useClass";
import { ApiClientError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AvatarUpload } from "@/components/ui/avatar-upload";
import { DualDateInput } from "@/components/DualDateInput";
import { FileUpload } from "@/components/ui/file-upload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { GuardianManagerDialog } from "@/app/admin/_components/GuardianManagerDialog";
import { StudentExamTab } from "@/app/admin/_components/StudentExamTab";
import { BulkUploadDialog } from "@/app/admin/_components/BulkUploadDialog";
import { BulkPasswordResetDialog } from "@/app/admin/_components/BulkPasswordResetDialog";
import { useAuth } from "@/hooks/useAuth";
import { useFeatures } from "@/hooks/useFeatures";
import { usePermission } from "@/hooks/usePermission";
import { useScholarshipAccess } from "@/hooks/useScholarships";
import { targetHeadsLabel } from "../accounting/components/scholarship-constants";
import { useAcademicYearContext } from "@/hooks/useAcademicYearContext";
import { YearSelect } from "@/components/YearSelect";
import type { YearOption } from "@/hooks/useYearOptions";
import { bsSuffix } from "@/lib/bs-format";

type StudentFormState = {
  student: StudentRecordStudentInput;
  guardians: StudentGuardianInput[];
};

type BackendFieldError = {
  field: string;
  message: string;
};

const EMPTY_GUARDIAN: StudentGuardianInput = {
  guardianId: "",
  relationship: "father",
  isPrimary: true,
  isEmergencyContact: true,
  canPickup: true,
  livesWithStudent: true,
  notes: "",
};

const DEFAULT_FORM_STATE: StudentFormState = {
  student: {
    fullname: "",
    phone: "",
    email: "",
    address: "",
    username: "",
    password: "",
    isActive: false,
    admissionNumber: "",
    rollNumber: "",
    photoUrl: "",
    dateOfBirth: "",
    gender: "",
    bloodGroup: "",
    nationality: "",
    religion: "",
    casteEthnicity: undefined,
    motherTongue: "",
    disabilityType: undefined,
    hasEcdExperience: false,
    scholarshipType: undefined,
    province: "",
    district: "",
    municipality: "",
    wardNumber: undefined,
    identificationNumber: "",
    house: "",
    previousSchool: "",
    medicalNotes: "",
    allergies: [],
    medications: [],
    emergencyContactName: "",
    emergencyContactPhone: "",
    emergencyContactRelation: "",
    academicYear: "",
    classId: "",
    sectionId: "",
    batchId: "",
    admissionDate: "",
    joinedOn: "",
    exitDate: "",
    exitReason: "",
    status: "pending_admission",
    notes: "",
  },
  guardians: [],
};

const NONE_VALUE = "__none__";
const SECTION_IDS = [
  "basics",
  "enrollment",
  "transport",
  "guardians",
  "optional",
  "iemis",
] as const;
type SectionId = (typeof SECTION_IDS)[number];
type StudentFormErrors = Record<string, string>;
const DEFAULT_OPEN_SECTIONS: Record<SectionId, boolean> = {
  basics: true,
  enrollment: true,
  transport: false,
  guardians: false,
  optional: false,
  iemis: false,
};
const RELATIONSHIP_OPTIONS: StudentGuardianInput["relationship"][] = [
  "father",
  "mother",
  "guardian",
  "brother",
  "sister",
  "uncle",
  "aunt",
  "grandfather",
  "grandmother",
  "other",
];
const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];
const BLOOD_GROUP_OPTIONS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const CASTE_ETHNICITY_OPTIONS = [
  { value: "DALIT", label: "Dalit" },
  { value: "JANAJATI", label: "Janajati" },
  { value: "BRAHMIN_CHHETRI", label: "Brahmin / Chhetri" },
  { value: "MADHESI", label: "Madhesi" },
  { value: "MUSLIM", label: "Muslim" },
  { value: "OTHER", label: "Other" },
] as const;
const DISABILITY_TYPE_OPTIONS = [
  { value: "NONE", label: "None" },
  { value: "PHYSICAL", label: "Physical" },
  { value: "VISUAL", label: "Visual" },
  { value: "HEARING", label: "Hearing" },
  { value: "INTELLECTUAL", label: "Intellectual" },
  { value: "MULTIPLE", label: "Multiple" },
] as const;
const SCHOLARSHIP_TYPE_OPTIONS = [
  { value: "NONE", label: "None" },
  { value: "DALIT", label: "Dalit" },
  { value: "FEMALE", label: "Female" },
  { value: "MARGINALIZED", label: "Marginalized" },
  { value: "MARTYR_CHILD", label: "Martyr's Child" },
  { value: "MERIT_BASED", label: "Merit Based" },
] as const;
const PHONE_REGEX = /^[0-9\+\-\s\(\)]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const optionalTextField = (max: number, label: string) =>
  z.union([
    z.literal(""),
    z.string().trim().max(max, `${label} cannot exceed ${max} characters`),
  ]);

const optionalEmailField = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(120, "Email cannot exceed 120 characters"),
]);

const optionalDateField = z.union([
  z.literal(""),
  z.string().regex(DATE_REGEX, "Please enter a valid date"),
]);

const optionalUuidField = z.union([
  z.literal(""),
  z.string().uuid("Please select a valid option"),
]);

const studentEditorValidationSchema = z.object({
  student: z.object({
    fullname: z
      .string()
      .trim()
      .min(2, "Student name is required")
      .max(120, "Student name cannot exceed 120 characters"),
    phone: z
      .string()
      .trim()
      .min(7, "Phone number is required")
      .max(30, "Phone number cannot exceed 30 characters")
      .regex(PHONE_REGEX, "Phone number contains unsupported characters"),
    email: optionalEmailField,
    address: optionalTextField(300, "Address"),
    username: z.union([
      z.literal(""),
      z
        .string()
        .trim()
        .min(3, "Username must be at least 3 characters")
        .max(60, "Username cannot exceed 60 characters")
        .regex(/^[a-z0-9._-]+$/i, "Username contains unsupported characters"),
    ]),
    password: optionalTextField(80, "Password"),
    academicYear: z.string().trim().min(1, "Academic year is required"),
    classId: z.string().uuid("Main class is required"),
    sectionId: optionalUuidField,
    batchId: z.string().uuid("Batch is required"),
    admissionNumber: optionalTextField(40, "Admission number"),
    rollNumber: optionalTextField(40, "Roll number"),
    photoUrl: z.union([z.literal(""), z.string().trim().url("Invalid photo URL")]),
    dateOfBirth: optionalDateField,
    admissionDate: optionalDateField,
    gender: optionalTextField(30, "Gender"),
    bloodGroup: optionalTextField(10, "Blood group"),
    nationality: optionalTextField(60, "Nationality"),
    religion: optionalTextField(60, "Religion"),
    casteEthnicity: z
      .enum([
        "DALIT",
        "JANAJATI",
        "BRAHMIN_CHHETRI",
        "MADHESI",
        "MUSLIM",
        "OTHER",
      ])
      .optional(),
    motherTongue: optionalTextField(80, "Mother tongue"),
    disabilityType: z
      .enum([
        "NONE",
        "PHYSICAL",
        "VISUAL",
        "HEARING",
        "INTELLECTUAL",
        "MULTIPLE",
      ])
      .optional(),
    hasEcdExperience: z.boolean().optional(),
    scholarshipType: z
      .enum([
        "NONE",
        "DALIT",
        "FEMALE",
        "MARGINALIZED",
        "MARTYR_CHILD",
        "MERIT_BASED",
      ])
      .optional(),
    province: optionalTextField(80, "Province"),
    district: optionalTextField(80, "District"),
    municipality: optionalTextField(80, "Municipality"),
    wardNumber: z
      .number()
      .int()
      .min(1, "Ward number must be at least 1")
      .max(999, "Ward number cannot exceed 999")
      .optional(),
    identificationNumber: optionalTextField(60, "Identification number"),
    house: optionalTextField(40, "House"),
    previousSchool: optionalTextField(140, "Previous school"),
    emergencyContactName: optionalTextField(120, "Emergency contact name"),
    emergencyContactPhone: z.union([
      z.literal(""),
      z
        .string()
        .trim()
        .min(7, "Emergency contact phone must be at least 7 digits")
        .max(30, "Emergency contact phone cannot exceed 30 characters")
        .regex(
          PHONE_REGEX,
          "Emergency contact phone contains unsupported characters",
        ),
    ]),
    emergencyContactRelation: optionalTextField(
      80,
      "Emergency contact relation",
    ),
    medicalNotes: optionalTextField(500, "Medical notes"),
    notes: optionalTextField(1000, "Administrative notes"),
  }),
  guardians: z.array(
    z.object({
      guardianId: z.string().uuid("Please select a guardian"),
      relationship: z.enum(RELATIONSHIP_OPTIONS),
      isPrimary: z.boolean().optional(),
      isEmergencyContact: z.boolean().optional(),
      canPickup: z.boolean().optional(),
      livesWithStudent: z.boolean().optional(),
      notes: optionalTextField(300, "Guardian notes"),
    }),
  ),
});

const formatDate = (value?: string | null) => {
  if (!value) return "Not set";
  return (
    new Date(value).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }) + bsSuffix(value)
  );
};

const formatBytes = (value?: number | null) => {
  if (!value) return "";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
};

const statusTone = (status?: string) => {
  switch (status) {
    case "pending_admission":
      return "bg-violet-50 text-violet-700 border-violet-200";
    case "graduated":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "transferred":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "withdrawn":
    case "inactive":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-sky-50 text-sky-700 border-sky-200";
  }
};

const priorityTone = (priority: string) => {
  switch (priority) {
    case "urgent":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "high":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "low":
      return "bg-slate-50 text-slate-700 border-slate-200";
    default:
      return "bg-sky-50 text-sky-700 border-sky-200";
  }
};

const dateInputValue = (value?: string) => (value ? value.slice(0, 10) : "");

const normalizeOptional = (value?: string) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

const getCreateStudentErrorMessage = (error: Error) => {
  const message = error.message?.trim();
  if (!message || message.toLowerCase() === "failed to create student record") {
    return "We couldn't create the student record. Please check the details and try again.";
  }
  return message;
};

const isBackendFieldErrorArray = (
  value: unknown,
): value is BackendFieldError[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      Boolean(item) &&
      typeof item === "object" &&
      typeof (item as BackendFieldError).field === "string" &&
      typeof (item as BackendFieldError).message === "string",
  );

const getApiErrorFieldErrors = (error: unknown): StudentFormErrors | null => {
  if (
    !(error instanceof ApiClientError) ||
    !isBackendFieldErrorArray(error.details)
  ) {
    return null;
  }

  return Object.fromEntries(
    error.details
      .filter((item) => item.field.trim().length > 0)
      .map((item) => [item.field, item.message]),
  );
};

const useDebounce = (value: string, delay = 1500): string => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [value, delay]);

  return debouncedValue;
};

const remapGuardianErrorPath = (
  path: string,
  sourceIndexByPayloadIndex?: number[] | null,
) => {
  if (!path.startsWith("guardians.") || !sourceIndexByPayloadIndex?.length) {
    return path;
  }

  const segments = path.split(".");
  const payloadIndex = Number.parseInt(segments[1] || "", 10);

  if (Number.isNaN(payloadIndex)) {
    return path;
  }

  const sourceIndex = sourceIndexByPayloadIndex[payloadIndex];
  if (sourceIndex === undefined) {
    return path;
  }

  segments[1] = String(sourceIndex);
  return segments.join(".");
};

const sanitizeStudentPayload = (
  student: StudentRecordStudentInput,
): StudentRecordStudentInput => {
  const payload: StudentRecordStudentInput = {
    ...student,
    fullname: student.fullname.trim(),
    phone: student.phone.trim(),
    email: normalizeOptional(student.email),
    address: normalizeOptional(student.address),
    username: normalizeOptional(student.username),
    password: normalizeOptional(student.password),
    admissionNumber: normalizeOptional(student.admissionNumber),
    rollNumber: normalizeOptional(student.rollNumber),
    gender: normalizeOptional(student.gender),
    bloodGroup: normalizeOptional(student.bloodGroup),
    nationality: normalizeOptional(student.nationality),
    religion: normalizeOptional(student.religion),
    motherTongue: normalizeOptional(student.motherTongue),
    province: normalizeOptional(student.province),
    district: normalizeOptional(student.district),
    municipality: normalizeOptional(student.municipality),
    identificationNumber: normalizeOptional(student.identificationNumber),
    house: normalizeOptional(student.house),
    previousSchool: normalizeOptional(student.previousSchool),
    medicalNotes: normalizeOptional(student.medicalNotes),
    emergencyContactName: normalizeOptional(student.emergencyContactName),
    emergencyContactPhone: normalizeOptional(student.emergencyContactPhone),
    emergencyContactRelation: normalizeOptional(
      student.emergencyContactRelation,
    ),
    academicYear: normalizeOptional(student.academicYear),
    classId: normalizeOptional(student.classId),
    sectionId: normalizeOptional(student.sectionId),
    batchId: normalizeOptional(student.batchId),
    dateOfBirth: normalizeOptional(student.dateOfBirth),
    admissionDate: normalizeOptional(student.admissionDate),
    joinedOn: normalizeOptional(student.joinedOn),
    exitDate: normalizeOptional(student.exitDate),
    exitReason: normalizeOptional(student.exitReason),
    notes: normalizeOptional(student.notes),
    allergies: student.allergies?.filter(Boolean) || [],
    medications: student.medications?.filter(Boolean) || [],
  };

  if (!payload.password) {
    delete payload.password;
  }

  return payload;
};

const buildGuardiansSubmission = (guardians: StudentGuardianInput[]) => {
  const payload: StudentGuardianInput[] = [];
  const sourceIndexByPayloadIndex: number[] = [];

  guardians.forEach((guardian, index) => {
    const guardianId = guardian.guardianId.trim();

    if (!guardianId) {
      return;
    }

    const sanitizedGuardian: StudentGuardianInput = {
      guardianId,
      relationship: guardian.relationship,
      isPrimary: guardian.isPrimary,
      isEmergencyContact: guardian.isEmergencyContact,
      canPickup: guardian.canPickup,
      livesWithStudent: guardian.livesWithStudent,
      notes: normalizeOptional(guardian.notes),
    };

    payload.push(sanitizedGuardian);
    sourceIndexByPayloadIndex.push(index);
  });

  return {
    payload,
    sourceIndexByPayloadIndex,
  };
};

const buildFormStateFromRecord = (
  record: StudentRecordDetail,
): StudentFormState => ({
  student: {
    fullname: record.student.fullname,
    phone: record.student.phone,
    email: record.student.email || "",
    address: record.student.address || "",
    username: record.student.username,
    password: "",
    isActive: record.student.isActive,
    admissionNumber: record.profile?.admissionNumber || "",
    rollNumber: record.profile?.rollNumber || "",
    photoUrl: record.profile?.photoUrl || "",
    dateOfBirth: dateInputValue(record.profile?.dateOfBirth),
    gender: record.profile?.gender || "",
    bloodGroup: record.profile?.bloodGroup || "",
    nationality: record.profile?.nationality || "",
    religion: record.profile?.religion || "",
    casteEthnicity: record.profile?.casteEthnicity,
    motherTongue: record.profile?.motherTongue || "",
    disabilityType: record.profile?.disabilityType,
    hasEcdExperience: record.profile?.hasEcdExperience ?? false,
    scholarshipType: record.profile?.scholarshipType,
    province: record.profile?.province || "",
    district: record.profile?.district || "",
    municipality: record.profile?.municipality || "",
    wardNumber: record.profile?.wardNumber ?? undefined,
    identificationNumber: record.profile?.identificationNumber || "",
    house: record.profile?.house || "",
    previousSchool: record.profile?.previousSchool || "",
    medicalNotes: record.profile?.medicalNotes || "",
    allergies: record.profile?.allergies || [],
    medications: record.profile?.medications || [],
    emergencyContactName: record.profile?.emergencyContactName || "",
    emergencyContactPhone: record.profile?.emergencyContactPhone || "",
    emergencyContactRelation: record.profile?.emergencyContactRelation || "",
    academicYear: record.profile?.academicYear || "",
    classId: record.profile?.classId || "",
    sectionId: record.profile?.sectionId || "",
    batchId: record.profile?.batchId || "",
    admissionDate: dateInputValue(record.profile?.admissionDate),
    joinedOn: dateInputValue(record.profile?.joinedOn),
    exitDate: dateInputValue(record.profile?.exitDate),
    exitReason: record.profile?.exitReason || "",
    status:
      (record.profile?.status as StudentRecordStudentInput["status"]) ||
      "active",
    notes: record.profile?.notes || "",
  },
  guardians:
    record.guardians.length > 0
      ? record.guardians.map((guardian) => ({
          guardianId: guardian.id,
          relationship:
            guardian.relationship as StudentGuardianInput["relationship"],
          isPrimary: guardian.isPrimary,
          isEmergencyContact: guardian.isEmergencyContact,
          canPickup: guardian.canPickup,
          livesWithStudent: guardian.livesWithStudent,
          notes: guardian.notes || "",
        }))
      : [],
});

const mapIssuesToErrors = (issues: z.ZodIssue[]): StudentFormErrors => {
  const errors: StudentFormErrors = {};

  for (const issue of issues) {
    const path = issue.path.join(".");
    if (!path || errors[path]) {
      continue;
    }
    errors[path] = issue.message;
  }

  return errors;
};

const getSectionForPath = (path: string): SectionId => {
  if (path.startsWith("guardians.")) {
    return "guardians";
  }

  if (
    path.startsWith("student.academicYear") ||
    path.startsWith("student.classId") ||
    path.startsWith("student.sectionId") ||
    path.startsWith("student.batchId") ||
    path.startsWith("student.rollNumber") ||
    path.startsWith("student.admissionNumber") ||
    path.startsWith("student.admissionDate")
  ) {
    return "enrollment";
  }

  if (
    path.startsWith("student.casteEthnicity") ||
    path.startsWith("student.motherTongue") ||
    path.startsWith("student.disabilityType") ||
    path.startsWith("student.hasEcdExperience") ||
    path.startsWith("student.scholarshipType") ||
    path.startsWith("student.province") ||
    path.startsWith("student.district") ||
    path.startsWith("student.municipality") ||
    path.startsWith("student.wardNumber")
  ) {
    return "iemis";
  }

  if (
    path.startsWith("student.dateOfBirth") ||
    path.startsWith("student.gender") ||
    path.startsWith("student.bloodGroup") ||
    path.startsWith("student.nationality") ||
    path.startsWith("student.religion") ||
    path.startsWith("student.identificationNumber") ||
    path.startsWith("student.house") ||
    path.startsWith("student.previousSchool") ||
    path.startsWith("student.username") ||
    path.startsWith("student.password") ||
    path.startsWith("student.emergencyContact") ||
    path.startsWith("student.medicalNotes") ||
    path.startsWith("student.notes")
  ) {
    return "optional";
  }

  return "basics";
};

const getSectionsWithErrors = (errors: StudentFormErrors) => {
  const sections = new Set<SectionId>();

  Object.keys(errors).forEach((path) => sections.add(getSectionForPath(path)));

  return sections;
};

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm text-rose-600">{message}</p>;
}

function getQueryErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiClientError || error instanceof Error) {
    const message = error.message?.trim();
    if (message) {
      return message;
    }
  }

  return fallback;
}

function RequiredAsterisk() {
  return <span className="ml-1 text-rose-500">*</span>;
}

function ExpandableFormSection({
  sectionId,
  title,
  description,
  open,
  errorCount,
  onToggle,
  children,
}: {
  sectionId: SectionId;
  title: string;
  description: string;
  open: boolean;
  errorCount: number;
  onToggle: (sectionId: SectionId) => void;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
      <button
        type="button"
        className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50"
        onClick={() => onToggle(sectionId)}
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            {errorCount > 0 ? (
              <Badge className="border border-rose-200 bg-rose-50 text-rose-700">
                {errorCount} {errorCount === 1 ? "error" : "errors"}
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        <ChevronDown
          className={cn(
            "mt-1 h-5 w-5 shrink-0 text-slate-400 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div className="border-t border-slate-100 px-5 py-5">{children}</div>
      ) : null}
    </section>
  );
}

function MetricCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent: string;
}) {
  return (
    <Card className="border-0 bg-white/90 py-0 shadow-sm ring-1 ring-slate-200/70">
      <CardContent className="px-5 py-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
          {label}
        </p>
        <p className={`mt-2 text-2xl font-semibold ${accent}`}>{value}</p>
      </CardContent>
    </Card>
  );
}

function StudentRecordEditorDialog({
  open,
  mode,
  initialRecord,
  onOpenChange,
}: {
  open: boolean;
  mode: "create" | "edit";
  initialRecord?: StudentRecordDetail | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const { has: hasFeature } = useFeatures();
  const { user, hasAny: hasAnyPermission } = usePermission();
  const hasTransportAdminAccess =
    user?.role === "principal" || user?.permissions?.includes("*");
  const canAssignTransport =
    hasFeature("transportation") &&
    (hasTransportAdminAccess ||
      (hasAnyPermission(["transport:view", "transport:routes:manage"]) &&
        hasAnyPermission(["transport:subscriptions:manage"])));
  const { selectedYear: globalSelectedYear } = useAcademicYearContext();
  const {
    data: yearsData,
    error: yearsError,
    isLoading: isAcademicYearsLoading,
  } = useAcademicYears(undefined, { enabled: open });
  const createBatch = useCreateBatch();
  const coursesQuery = useCourses();
  const [form, setForm] = useState<StudentFormState>(DEFAULT_FORM_STATE);
  const [formErrors, setFormErrors] = useState<StudentFormErrors>({});
  const guardianIndexMapRef = useRef<number[] | null>(null);
  const [openSections, setOpenSections] = useState<Record<SectionId, boolean>>(
    DEFAULT_OPEN_SECTIONS,
  );
  const [selectedOptionalSubjectIds, setSelectedOptionalSubjectIds] = useState<
    string[]
  >([]);
  const [selectedScholarshipSchemeId, setSelectedScholarshipSchemeId] =
    useState<string>("");
  const initialScholarshipAwardRef = useRef<{
    id: string;
    schemeId: string;
  } | null>(null);
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [guardianManagerOpen, setGuardianManagerOpen] = useState(false);
  // The course behind the currently-selected Year option — only tracked in
  // create mode, to auto-resolve which batch (admission cohort) a brand-new
  // student joins. Edit mode never touches batchId: a student's batch is
  // fixed at admission and changing their class/section later must not move it.
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const { data: courseBatchesData } = useBatches(
    { courseId: selectedCourseId || undefined, isActive: true },
    { enabled: open && mode === "create" && !!selectedCourseId },
  );
  const [transportRouteId, setTransportRouteId] = useState("");
  const [transportPickupStopId, setTransportPickupStopId] = useState("");
  const [batchForm, setBatchForm] = useState({
    name: "",
    academicYearId: "",
    courseId: "",
    description: "",
  });
  const {
    data: guardiansData,
    error: guardiansError,
    isLoading: isGuardiansLoading,
  } = useQuery({
    queryKey: ["guardians"],
    queryFn: () => guardiansApi.list(),
    enabled: open,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { canManage: canManageScholarships } = useScholarshipAccess();
  const { data: scholarshipSchemesData } = useQuery({
    queryKey: ["scholarship-schemes", "active"],
    queryFn: () => accountingApi.listScholarshipSchemes(true),
    enabled: open && canManageScholarships,
    staleTime: 120_000,
    refetchOnWindowFocus: false,
  });
  const activeScholarshipSchemes: ScholarshipScheme[] =
    scholarshipSchemesData?.schemes ?? [];

  const { data: transportRoutesData } = useQuery({
    queryKey: ["transport", "routes", "active"],
    queryFn: () => transportApi.listRoutes({ isActive: true }),
    enabled: open && mode === "create" && canAssignTransport,
    retry: false,
    staleTime: 120_000,
    refetchOnWindowFocus: false,
  });

  const { data: transportRouteDetail, isLoading: isTransportDetailLoading } =
    useQuery({
      queryKey: ["transport", "route", transportRouteId],
      queryFn: () => transportApi.getRoute(transportRouteId),
      enabled: open && mode === "create" && canAssignTransport && !!transportRouteId,
      staleTime: 120_000,
      refetchOnWindowFocus: false,
    });

  const classIdForOptionalSubjects = form.student.classId;
  const {
    data: optionalSubjectsForClassData,
    isLoading: isOptionalSubjectsLoading,
  } = useQuery({
    queryKey: ["optional-subjects-for-class", classIdForOptionalSubjects],
    queryFn: () =>
      subjectApi.getAll({
        classId: classIdForOptionalSubjects!,
        isCompulsory: false,
        isActive: true,
      }) as Promise<{
        subjects: Array<{
          _id: string;
          name: string;
          code: string;
          isCompulsory: boolean;
        }>;
      }>,
    enabled: open && !!classIdForOptionalSubjects,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const optionalSubjectsForClass = optionalSubjectsForClassData?.subjects ?? [];

  useEffect(() => {
    if (!open) return;

    setFormErrors({});
    guardianIndexMapRef.current = null;
    setOpenSections(DEFAULT_OPEN_SECTIONS);
    setSelectedOptionalSubjectIds([]);
    setSelectedScholarshipSchemeId("");
    initialScholarshipAwardRef.current = null;
    setTransportRouteId("");
    setTransportPickupStopId("");
    setSelectedCourseId(null);

    if (mode === "edit" && initialRecord) {
      setForm(buildFormStateFromRecord(initialRecord));
      // Pre-populate optional subjects for edit mode
      studentRecordsApi
        .getOptionalSubjects(initialRecord.student.id)
        .then((enrollments) => {
          setSelectedOptionalSubjectIds(
            enrollments.map((e: OptionalSubjectEnrollment) => e.subjectId),
          );
        })
        .catch(() => {
          // Non-critical; enrollments stay empty
        });
      return;
    }

    setForm(DEFAULT_FORM_STATE);
  }, [open, mode, initialRecord]);

  // Separate from the reset above so a late permission load can't wipe the form.
  useEffect(() => {
    if (!open || mode !== "edit" || !initialRecord || !canManageScholarships) return;
    accountingApi
      .listStudentScholarships(initialRecord.student.id)
      .then((data) => {
        const active = data.scholarships.find((s) => s.status === "ACTIVE");
        if (active && active.scheme) {
          setSelectedScholarshipSchemeId(active.scheme.id);
          initialScholarshipAwardRef.current = {
            id: active.id,
            schemeId: active.scheme.id,
          };
        }
      })
      .catch(() => {
        // Non-critical; scholarship stays unselected
      });
  }, [open, mode, initialRecord, canManageScholarships]);

  const applyServerFieldErrors = (error: unknown) => {
    const nextErrors = getApiErrorFieldErrors(error);
    if (!nextErrors || Object.keys(nextErrors).length === 0) {
      return false;
    }

    const remappedErrors = Object.fromEntries(
      Object.entries(nextErrors).map(([path, message]) => [
        remapGuardianErrorPath(path, guardianIndexMapRef.current),
        message,
      ]),
    );

    const sectionsWithErrors = getSectionsWithErrors(remappedErrors);
    setFormErrors(remappedErrors);
    setOpenSections((current) => ({
      ...current,
      ...Object.fromEntries(
        Array.from(sectionsWithErrors).map((section) => [section, true]),
      ),
    }));

    return true;
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateStudentRecordInput) =>
      studentRecordsApi.create(payload),
    onSuccess: async (response) => {
      guardianIndexMapRef.current = null;

      if (selectedOptionalSubjectIds.length > 0 && form.student.academicYear) {
        try {
          await studentRecordsApi.setOptionalSubjects(
            response.record.student.id,
            {
              subjectIds: selectedOptionalSubjectIds,
              academicYear: form.student.academicYear,
            },
          );
        } catch {
          toast.warning(
            "Student created but optional subject enrollment failed. Edit the student profile to retry.",
          );
        }
      }

      if (selectedScholarshipSchemeId) {
        try {
          await accountingApi.awardScholarship(response.record.student.id, {
            schemeId: selectedScholarshipSchemeId,
          });
        } catch {
          toast.warning(
            "Student created but scholarship assignment failed. Award it from the student's Accounting tab.",
          );
        }
      }

      if (transportRouteId && transportPickupStopId) {
        transportApi
          .createSubscription({
            studentUserId: response.record.student.id,
            routeId: transportRouteId,
            pickupStopId: transportPickupStopId,
            dropStopId: transportPickupStopId,
          })
          .then(() => {
            queryClient.invalidateQueries({ queryKey: ["transport"] });
          })
          .catch(() => {
            toast.warning(
              "Student created but transport subscription failed. Assign it from the Transport section.",
            );
          });
      }

      toast.success("Student record created", {
        description: `Login username: ${response.provisioning.username} | password: ${response.provisioning.password}. Access remains disabled until accounting admission is completed.`,
      });
      queryClient.invalidateQueries({ queryKey: ["student-records"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.setQueryData(
        ["student-record", response.record.student.id],
        response.record,
      );
      onOpenChange(false);
    },
    onError: (error: Error) => {
      applyServerFieldErrors(error);
      toast.error(getCreateStudentErrorMessage(error));
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateStudentRecordInput) =>
      studentRecordsApi.update(initialRecord!.student.id, payload),
    onSuccess: async (response) => {
      guardianIndexMapRef.current = null;

      const academicYear =
        form.student.academicYear || initialRecord?.profile?.academicYear;
      if (academicYear) {
        try {
          await studentRecordsApi.setOptionalSubjects(response.student.id, {
            subjectIds: selectedOptionalSubjectIds,
            academicYear,
          });
          queryClient.invalidateQueries({
            queryKey: ["student-optional-subjects", response.student.id],
          });
        } catch {
          toast.warning(
            "Profile updated but optional subject enrollment failed.",
          );
        }
      }

      // Handle scholarship change on edit
      const initialAward = initialScholarshipAwardRef.current;
      const newSchemeId = selectedScholarshipSchemeId;
      if (newSchemeId !== (initialAward?.schemeId ?? "")) {
        try {
          if (initialAward) {
            await accountingApi.revokeScholarship(
              response.student.id,
              initialAward.id,
            );
          }
          if (newSchemeId) {
            await accountingApi.awardScholarship(response.student.id, {
              schemeId: newSchemeId,
            });
          }
        } catch {
          toast.warning(
            "Profile updated but scholarship change failed. Update it from the student's Accounting tab.",
          );
        }
      }

      toast.success("Student record updated");
      queryClient.invalidateQueries({ queryKey: ["student-records"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.setQueryData(
        ["student-record", response.student.id],
        response,
      );
      onOpenChange(false);
    },
    onError: (error: Error) => {
      applyServerFieldErrors(error);
      toast.error(error.message);
    },
  });

  const years = (yearsData?.data || []) as Array<{
    _id: string;
    title: string;
  }>;
  const guardians = guardiansData?.items || [];
  const guardiansById = new Map<string, GuardianProfile>(
    guardians.map((guardian) => [guardian.id, guardian]),
  );
  const enrollmentOptionsError = yearsError
    ? getQueryErrorMessage(yearsError, "Unable to load academic years.")
    : null;
  const isEnrollmentOptionsLoading = isAcademicYearsLoading;
  const guardianOptionsError = guardiansError
    ? getQueryErrorMessage(guardiansError, "Unable to load guardians.")
    : null;
  const isGuardianOptionsLoading = isGuardiansLoading;

  const setStudentField = <K extends keyof StudentRecordStudentInput>(
    key: K,
    value: StudentRecordStudentInput[K],
  ) => {
    const errorKey = `student.${String(key)}`;

    setForm((current) => ({
      ...current,
      student: {
        ...current.student,
        [key]: value,
      },
    }));
    setFormErrors((current) => {
      if (!current[errorKey]) {
        return current;
      }

      const next = { ...current };
      delete next[errorKey];
      return next;
    });
  };

  // One Year pick sets class + section + academic year together. Academic
  // year prefers the globally-selected year (course-generated classes carry
  // no academicYear of their own) and falls back to the class's own value
  // for legacy batch-scoped classes. Batch is only touched in create mode —
  // edit mode leaves it exactly as it was (see selectedCourseId above).
  const handleYearSelect = (option: YearOption | null) => {
    const courseChanged = mode === "create" && (option?.courseId ?? null) !== selectedCourseId;

    setForm((current) => ({
      ...current,
      student: {
        ...current.student,
        classId: option?.classId || "",
        sectionId: option?.sectionId || "",
        academicYear:
          globalSelectedYear?.title || option?.academicYear || current.student.academicYear,
        ...(courseChanged ? { batchId: "" } : {}),
      },
    }));
    setSelectedCourseId(option?.courseId ?? null);
    setFormErrors((current) => {
      if (
        !current["student.classId"] &&
        !current["student.sectionId"] &&
        !current["student.academicYear"]
      ) {
        return current;
      }
      const next = { ...current };
      delete next["student.classId"];
      delete next["student.sectionId"];
      delete next["student.academicYear"];
      return next;
    });
  };

  // Auto-resolves batch (the admission cohort) for a brand-new student once
  // their course is unambiguous — a course with exactly one active batch
  // needs no staff decision. Zero or multiple active batches falls back to
  // the compact Batch picker rendered below instead of guessing.
  const courseBatches = courseBatchesData?.batches;
  useEffect(() => {
    if (mode !== "create" || !selectedCourseId) return;
    if (courseBatches?.length === 1 && form.student.batchId !== courseBatches[0]._id) {
      setStudentField("batchId", courseBatches[0]._id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, selectedCourseId, courseBatches]);

  const needsBatchFallback =
    mode === "create" && !!selectedCourseId && courseBatches?.length !== 1;

  const setGuardianField = <K extends keyof StudentGuardianInput>(
    index: number,
    key: K,
    value: StudentGuardianInput[K],
  ) => {
    const errorKey = `guardians.${index}.${String(key)}`;

    setForm((current) => ({
      ...current,
      guardians: current.guardians.map((guardian, guardianIndex) =>
        guardianIndex === index
          ? {
              ...guardian,
              [key]: value,
            }
          : guardian,
      ),
    }));
    setFormErrors((current) => {
      if (!current[errorKey]) {
        return current;
      }

      const next = { ...current };
      delete next[errorKey];
      return next;
    });
  };

  const submit = () => {
    const validation = studentEditorValidationSchema.safeParse(form);

    if (!validation.success) {
      const nextErrors = mapIssuesToErrors(validation.error.issues);
      const sectionsWithErrors = getSectionsWithErrors(nextErrors);

      setFormErrors(nextErrors);
      setOpenSections((current) => ({
        ...current,
        ...Object.fromEntries(
          Array.from(sectionsWithErrors).map((section) => [section, true]),
        ),
      }));

      toast.error("Please fix the highlighted fields before saving.");
      return;
    }

    setFormErrors({});
    guardianIndexMapRef.current = null;

    const studentPayload = sanitizeStudentPayload({
      ...form.student,
      allergies: form.student.allergies,
      medications: form.student.medications,
    });
    const { payload: guardiansPayload, sourceIndexByPayloadIndex } =
      buildGuardiansSubmission(form.guardians);
    guardianIndexMapRef.current = sourceIndexByPayloadIndex;

    if (mode === "create") {
      createMutation.mutate({
        student: studentPayload,
        guardians: guardiansPayload,
      });
      return;
    }

    updateMutation.mutate({
      student: studentPayload,
      guardians: guardiansPayload,
    });
  };

  const toggleSection = (sectionId: SectionId) => {
    setOpenSections((current) => ({
      ...current,
      [sectionId]: !current[sectionId],
    }));
  };

  const getFieldError = (path: string) => formErrors[path];
  const getSectionErrorCount = (sectionId: SectionId) =>
    Object.keys(formErrors).filter(
      (path) => getSectionForPath(path) === sectionId,
    ).length;

  const isPending = createMutation.isPending || updateMutation.isPending;
  const isCreatingBatch = createBatch.isPending;

  const handleCreateBatch = async () => {
    if (!batchForm.name.trim() || !batchForm.academicYearId) {
      toast.error("Batch name and academic year are required");
      return;
    }

    if (!batchForm.courseId) {
      toast.error("Course is required for batch");
      return;
    }

    const selectedYear = years.find(
      (year) => year._id === batchForm.academicYearId,
    );

    try {
      const created = await createBatch.mutateAsync({
        name: batchForm.name.trim(),
        academicYearId: batchForm.academicYearId,
        academicYear: selectedYear?.title,
        courseId: batchForm.courseId,
        description: batchForm.description.trim() || undefined,
        isActive: true,
      });

      toast.success("Batch created");
      setStudentField("batchId", created._id);
      if (selectedYear?.title) {
        setStudentField("academicYear", selectedYear.title);
      }
      setBatchForm({
        name: "",
        academicYearId: "",
        courseId: "",
        description: "",
      });
      setBatchDialogOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create batch",
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[92vh] max-h-[92vh] max-w-5xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b bg-slate-50 px-6 py-4">
          <DialogTitle>
            {mode === "create"
              ? "Create Student Record"
              : "Update Student Record"}
          </DialogTitle>
          <DialogDescription>
            Capture student identity, guardians, enrollment details, health
            notes, and emergency contacts in one structured profile.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-6 px-6 py-6">
            {Object.keys(formErrors).length > 0 ? (
              <Alert
                variant="destructive"
                className="border-rose-200 bg-rose-50 text-rose-800"
              >
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Form needs attention</AlertTitle>
                <AlertDescription>
                  <p>
                    Fix the highlighted fields before saving this student
                    record.
                  </p>
                  <p className="mt-2 text-xs">
                    {Object.values(formErrors).slice(0, 4).join(" • ")}
                  </p>
                </AlertDescription>
              </Alert>
            ) : null}

            {enrollmentOptionsError ? (
              <Alert
                variant="destructive"
                className="border-amber-200 bg-amber-50 text-amber-900"
              >
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Some form options failed to load</AlertTitle>
                <AlertDescription>{enrollmentOptionsError}</AlertDescription>
              </Alert>
            ) : null}

            <ExpandableFormSection
              sectionId="basics"
              title="Student Basics"
              description="Keep this first step minimal: name, phone, and a couple of contact details."
              open={openSections.basics}
              errorCount={getSectionErrorCount("basics")}
              onToggle={toggleSection}
            >
              <div className="mb-4">
                <AvatarUpload
                  value={form.student.photoUrl}
                  onChange={(url) => setStudentField("photoUrl", url)}
                  fallbackLabel="Student photo"
                />
                <FieldError message={getFieldError("student.photoUrl")} />
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>
                    Full Name
                    <RequiredAsterisk />
                  </Label>
                  <Input
                    value={form.student.fullname || ""}
                    onChange={(event) =>
                      setStudentField("fullname", event.target.value)
                    }
                    placeholder="Student full name"
                  />
                  <FieldError message={getFieldError("student.fullname")} />
                </div>
                <div className="space-y-2">
                  <Label>
                    Phone
                    <RequiredAsterisk />
                  </Label>
                  <Input
                    value={form.student.phone || ""}
                    onChange={(event) =>
                      setStudentField("phone", event.target.value)
                    }
                    placeholder="98XXXXXXXX"
                  />
                  <FieldError message={getFieldError("student.phone")} />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    value={form.student.email || ""}
                    onChange={(event) =>
                      setStudentField("email", event.target.value)
                    }
                    placeholder="student@email.com"
                  />
                  <FieldError message={getFieldError("student.email")} />
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <Label>Address</Label>
                <Input
                  value={form.student.address || ""}
                  onChange={(event) =>
                    setStudentField("address", event.target.value)
                  }
                  placeholder="Permanent address"
                />
                <FieldError message={getFieldError("student.address")} />
              </div>
            </ExpandableFormSection>

            <ExpandableFormSection
              sectionId="enrollment"
              title="Enrollment"
              description="Only the key academic placement fields are required up front."
              open={openSections.enrollment}
              errorCount={getSectionErrorCount("enrollment")}
              onToggle={toggleSection}
            >
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2 md:col-span-2">
                  <Label>
                    Year
                    <RequiredAsterisk />
                  </Label>
                  <YearSelect
                    value={form.student.sectionId || form.student.classId || ""}
                    onChange={handleYearSelect}
                    enabled={open}
                    placeholder="Select class & section"
                  />
                  <FieldError
                    message={
                      getFieldError("student.classId") ||
                      getFieldError("student.sectionId") ||
                      getFieldError("student.academicYear")
                    }
                  />
                </div>
              </div>

              {needsBatchFallback && (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2">
                    <div className="flex items-center justify-between gap-3">
                      <Label>
                        Batch
                        <RequiredAsterisk />
                      </Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-sky-700"
                        onClick={() => {
                          const matchedYear = years.find(
                            (year) => year.title === form.student.academicYear,
                          );
                          setBatchForm((current) => ({
                            ...current,
                            academicYearId:
                              current.academicYearId || matchedYear?._id || "",
                            courseId: current.courseId || selectedCourseId || "",
                          }));
                          setBatchDialogOpen(true);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </Button>
                    </div>
                    <Select
                      value={form.student.batchId || NONE_VALUE}
                      onValueChange={(value) =>
                        setStudentField(
                          "batchId",
                          value === NONE_VALUE ? "" : value,
                        )
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select batch" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE_VALUE}>Not set</SelectItem>
                        {(courseBatches ?? []).map((batch) => (
                          <SelectItem key={batch._id} value={batch._id}>
                            {batch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={getFieldError("student.batchId")} />
                    <p className="text-xs text-muted-foreground">
                      {courseBatches?.length
                        ? "This course has multiple active batches — pick the intake this student is joining."
                        : "This course has no active batch yet — add one."}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-4 grid gap-4 md:grid-cols-4">
                <div className="space-y-2">
                  <Label>Roll Number</Label>
                  <Input
                    type="number"
                    value={form.student.rollNumber || ""}
                    onChange={(event) =>
                      setStudentField("rollNumber", event.target.value)
                    }
                    placeholder="Optional"
                  />
                  <FieldError message={getFieldError("student.rollNumber")} />
                </div>
                <div className="space-y-2">
                  <Label>Admission Number</Label>
                  <Input
                    type="number"
                    value={form.student.admissionNumber || ""}
                    onChange={(event) =>
                      setStudentField("admissionNumber", event.target.value)
                    }
                    placeholder="Optional"
                  />
                  <FieldError
                    message={getFieldError("student.admissionNumber")}
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Admission Date</Label>
                  <DualDateInput
                    value={form.student.admissionDate || ""}
                    onChange={(value) => setStudentField("admissionDate", value)}
                  />
                  <FieldError
                    message={getFieldError("student.admissionDate")}
                  />
                </div>
              </div>

              {form.student.classId ? (
                <div className="mt-4 space-y-2 rounded-md border border-sky-100 bg-sky-50/60 p-4">
                  <Label className="text-sky-800 font-medium">
                    Optional Subjects
                  </Label>
                  <p className="text-xs text-slate-500">
                    Select the optional subject(s) this student will take
                    alongside the compulsory curriculum.
                  </p>
                  {isOptionalSubjectsLoading ? (
                    <p className="flex items-center gap-2 text-sm text-slate-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Loading optional subjects…
                    </p>
                  ) : optionalSubjectsForClass.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">
                      No optional subjects are configured for this class. Add
                      elective subjects in the Class → Subjects page first.
                    </p>
                  ) : (
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {optionalSubjectsForClass.map((subject) => (
                        <label
                          key={subject._id}
                          className="flex cursor-pointer items-start gap-2 rounded border border-slate-200 bg-white px-3 py-2 hover:bg-sky-50"
                        >
                          <Checkbox
                            checked={selectedOptionalSubjectIds.includes(
                              subject._id,
                            )}
                            onCheckedChange={(checked) => {
                              setSelectedOptionalSubjectIds((prev) =>
                                checked
                                  ? [...prev, subject._id]
                                  : prev.filter((id) => id !== subject._id),
                              );
                            }}
                          />
                          <div>
                            <p className="text-sm font-medium leading-tight">
                              {subject.name}
                            </p>
                            <p className="text-xs text-slate-400">
                              {subject.code}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}

              {canManageScholarships && activeScholarshipSchemes.length > 0 && (
                <div className="mt-4 space-y-2 rounded-md border border-amber-100 bg-amber-50/50 p-4">
                  <Label className="text-amber-800 font-medium">
                    Financial Aid / Scholarship
                  </Label>
                  <p className="text-xs text-slate-500">
                    Optionally assign a scholarship scheme. The discount will be
                    applied automatically on monthly billing.
                  </p>
                  <Select
                    value={selectedScholarshipSchemeId || "__none__"}
                    onValueChange={(v) =>
                      setSelectedScholarshipSchemeId(v === "__none__" ? "" : v)
                    }
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">No scholarship</SelectItem>
                      {activeScholarshipSchemes.map((scheme) => (
                        <SelectItem key={scheme.id} value={scheme.id}>
                          {scheme.name} —{" "}
                          {scheme.discountType === "PERCENTAGE"
                            ? `${scheme.discountValue}%`
                            : `Rs ${scheme.discountValue.toLocaleString()}`}{" "}
                          off {targetHeadsLabel(scheme.targetHeads)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </ExpandableFormSection>

            {mode === "create" && canAssignTransport && (
              <ExpandableFormSection
                sectionId="transport"
                title="Transportation"
                description="Optionally assign a school bus route and pickup stop for this student."
                open={openSections.transport}
                errorCount={getSectionErrorCount("transport")}
                onToggle={toggleSection}
              >
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Bus className="h-3.5 w-3.5 text-slate-500" />
                    Route
                  </Label>
                  <Select
                    value={transportRouteId || NONE_VALUE}
                    onValueChange={(value) => {
                      setTransportRouteId(value === NONE_VALUE ? "" : value);
                      setTransportPickupStopId("");
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="No transport" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_VALUE}>No transport</SelectItem>
                      {(transportRoutesData?.routes ?? []).map((route) => (
                        <SelectItem key={route.id} value={route.id}>
                          {route.name}
                          {route.code ? ` (${route.code})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {transportRouteId && (
                  <div className="space-y-2">
                    <Label>Pickup Stop</Label>
                    <Select
                      value={transportPickupStopId || NONE_VALUE}
                      onValueChange={(value) =>
                        setTransportPickupStopId(
                          value === NONE_VALUE ? "" : value,
                        )
                      }
                      disabled={isTransportDetailLoading}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue
                          placeholder={
                            isTransportDetailLoading
                              ? "Loading…"
                              : "Select stop"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE_VALUE}>Select stop</SelectItem>
                        {(transportRouteDetail?.stops ?? [])
                          .slice()
                          .sort((a, b) => a.sequence - b.sequence)
                          .map((stop) => (
                            <SelectItem key={stop.id} value={stop.id}>
                              {stop.location.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
              {!transportRouteId && (
                <p className="mt-2 text-xs text-slate-400 italic">
                  Leave unset if this student does not use school transport.
                </p>
              )}
              </ExpandableFormSection>
            )}

            <ExpandableFormSection
              sectionId="guardians"
              title="Guardians"
              description="Guardians live in their own directory. Link existing guardians to this student."
              open={openSections.guardians}
              errorCount={getSectionErrorCount("guardians")}
              onToggle={toggleSection}
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-500">
                    Link guardian profiles so siblings can share the same family
                    network.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setGuardianManagerOpen(true)}
                    >
                      Manage Guardians
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          guardians: [
                            ...current.guardians,
                            {
                              ...EMPTY_GUARDIAN,
                              isPrimary: false,
                              isEmergencyContact: false,
                            },
                          ],
                        }))
                      }
                    >
                      <Plus className="h-4 w-4" />
                      Add Link
                    </Button>
                  </div>
                </div>

                {guardianOptionsError ? (
                  <Alert
                    variant="destructive"
                    className="border-amber-200 bg-amber-50 text-amber-900"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Guardian directory unavailable</AlertTitle>
                    <AlertDescription>{guardianOptionsError}</AlertDescription>
                  </Alert>
                ) : null}

                {!isGuardianOptionsLoading && guardians.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-5 text-sm text-slate-500">
                    No guardians yet. Create a guardian profile in the manager
                    to link it here.
                  </div>
                ) : null}

                {form.guardians.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-5 text-sm text-slate-500">
                    No guardians linked yet. Add a link when you are ready.
                  </div>
                ) : null}

                {form.guardians.map((guardian, index) => {
                  const selectedGuardian = guardiansById.get(
                    guardian.guardianId,
                  );

                  return (
                    <div
                      key={`${guardian.guardianId || "new"}-${index}`}
                      className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4"
                    >
                      <div className="grid gap-4 md:grid-cols-[1.4fr_0.6fr]">
                        <div className="space-y-2">
                          <Label>Guardian</Label>
                          <Select
                            value={guardian.guardianId || NONE_VALUE}
                            onValueChange={(value) =>
                              setGuardianField(
                                index,
                                "guardianId",
                                value === NONE_VALUE ? "" : value,
                              )
                            }
                            disabled={
                              isGuardianOptionsLoading || guardians.length === 0
                            }
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue
                                placeholder={
                                  isGuardianOptionsLoading
                                    ? "Loading guardians"
                                    : "Select guardian"
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={NONE_VALUE}>
                                Select guardian
                              </SelectItem>
                              {guardians.map((guardianOption) => (
                                <SelectItem
                                  key={guardianOption.id}
                                  value={guardianOption.id}
                                >
                                  {guardianOption.fullName} ·{" "}
                                  {guardianOption.phone}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FieldError
                            message={getFieldError(
                              `guardians.${index}.guardianId`,
                            )}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Relationship</Label>
                          <Select
                            value={guardian.relationship}
                            onValueChange={(value) =>
                              setGuardianField(
                                index,
                                "relationship",
                                value as StudentGuardianInput["relationship"],
                              )
                            }
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {RELATIONSHIP_OPTIONS.map((relationship) => (
                                <SelectItem
                                  key={relationship}
                                  value={relationship}
                                >
                                  {relationship}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {selectedGuardian ? (
                        <div className="mt-4 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
                          <p>{selectedGuardian.phone}</p>
                          <p>{selectedGuardian.email || "No email"}</p>
                          <p>
                            {selectedGuardian.occupation || "No occupation"}
                          </p>
                          <p>{selectedGuardian.address || "No address"}</p>
                        </div>
                      ) : (
                        <p className="mt-4 text-sm text-slate-500">
                          Select a guardian to review contact details.
                        </p>
                      )}

                      <div className="mt-4 space-y-2">
                        <Label>Link Notes</Label>
                        <Textarea
                          rows={3}
                          value={guardian.notes || ""}
                          onChange={(event) =>
                            setGuardianField(index, "notes", event.target.value)
                          }
                        />
                        <FieldError
                          message={getFieldError(`guardians.${index}.notes`)}
                        />
                      </div>

                      <div className="mt-4 flex flex-wrap gap-6">
                        {[
                          { label: "Primary", key: "isPrimary" as const },
                          {
                            label: "Emergency contact",
                            key: "isEmergencyContact" as const,
                          },
                          { label: "Can pickup", key: "canPickup" as const },
                          {
                            label: "Lives with student",
                            key: "livesWithStudent" as const,
                          },
                        ].map((item) => (
                          <label
                            key={item.key}
                            className="flex items-center gap-2 text-sm text-slate-600"
                          >
                            <Checkbox
                              checked={Boolean(guardian[item.key])}
                              onCheckedChange={(checked) =>
                                setGuardianField(
                                  index,
                                  item.key,
                                  checked === true,
                                )
                              }
                            />
                            {item.label}
                          </label>
                        ))}
                      </div>

                      <div className="mt-4 flex justify-end">
                        {form.guardians.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-rose-600 hover:text-rose-700"
                            onClick={() => {
                              setForm((current) => ({
                                ...current,
                                guardians: current.guardians.filter(
                                  (_, guardianIndex) => guardianIndex !== index,
                                ),
                              }));
                              setFormErrors((current) =>
                                Object.fromEntries(
                                  Object.entries(current).filter(
                                    ([path]) => !path.startsWith("guardians."),
                                  ),
                                ),
                              );
                            }}
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ExpandableFormSection>

            <ExpandableFormSection
              sectionId="optional"
              title="Optional Details"
              description="Add these now if you have them; otherwise create the record and complete it later."
              open={openSections.optional}
              errorCount={getSectionErrorCount("optional")}
              onToggle={toggleSection}
            >
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Username</Label>
                  <Input
                    value={form.student.username || ""}
                    onChange={(event) =>
                      setStudentField("username", event.target.value)
                    }
                    placeholder="Auto-generated if empty"
                  />
                  <FieldError message={getFieldError("student.username")} />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input
                    value={form.student.password || ""}
                    onChange={(event) =>
                      setStudentField("password", event.target.value)
                    }
                    placeholder={
                      mode === "create"
                        ? "Auto-generated if empty"
                        : "Leave blank to keep current"
                    }
                  />
                  <FieldError message={getFieldError("student.password")} />
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={form.student.status || "pending_admission"}
                    onValueChange={(value) =>
                      setStudentField(
                        "status",
                        value as StudentRecordStudentInput["status"],
                      )
                    }
                    disabled={mode === "create"}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending_admission">
                        Pending Admission
                      </SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="graduated">Graduated</SelectItem>
                      <SelectItem value="transferred">Transferred</SelectItem>
                      <SelectItem value="withdrawn">Withdrawn</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                  {mode === "create" ? (
                    <p className="text-xs text-slate-500">
                      Status defaults to pending admission on record creation.
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Date of Birth</Label>
                  <DualDateInput
                    value={form.student.dateOfBirth || ""}
                    onChange={(value) => setStudentField("dateOfBirth", value)}
                  />
                  <FieldError message={getFieldError("student.dateOfBirth")} />
                </div>
                <div className="space-y-2">
                  <Label>Gender</Label>
                  <Select
                    value={form.student.gender || NONE_VALUE}
                    onValueChange={(value) =>
                      setStudentField(
                        "gender",
                        value === NONE_VALUE ? "" : value,
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_VALUE}>Not set</SelectItem>
                      {GENDER_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError message={getFieldError("student.gender")} />
                </div>
                <div className="space-y-2">
                  <Label>Blood Group</Label>
                  <Select
                    value={form.student.bloodGroup || NONE_VALUE}
                    onValueChange={(value) =>
                      setStudentField(
                        "bloodGroup",
                        value === NONE_VALUE ? "" : value,
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select blood group" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_VALUE}>Not set</SelectItem>
                      {BLOOD_GROUP_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError message={getFieldError("student.bloodGroup")} />
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Nationality</Label>
                  <Input
                    value={form.student.nationality || ""}
                    onChange={(event) =>
                      setStudentField("nationality", event.target.value)
                    }
                    placeholder="Optional"
                  />
                  <FieldError message={getFieldError("student.nationality")} />
                </div>
                <div className="space-y-2">
                  <Label>Religion</Label>
                  <Input
                    value={form.student.religion || ""}
                    onChange={(event) =>
                      setStudentField("religion", event.target.value)
                    }
                    placeholder="Optional"
                  />
                  <FieldError message={getFieldError("student.religion")} />
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Identification Number</Label>
                  <Input
                    value={form.student.identificationNumber || ""}
                    onChange={(event) =>
                      setStudentField(
                        "identificationNumber",
                        event.target.value,
                      )
                    }
                    placeholder="Optional"
                  />
                  <FieldError
                    message={getFieldError("student.identificationNumber")}
                  />
                </div>
                <div className="space-y-2">
                  <Label>House</Label>
                  <Input
                    value={form.student.house || ""}
                    onChange={(event) =>
                      setStudentField("house", event.target.value)
                    }
                    placeholder="Optional"
                  />
                  <FieldError message={getFieldError("student.house")} />
                </div>
                <div className="space-y-2">
                  <Label>Previous School</Label>
                  <Input
                    value={form.student.previousSchool || ""}
                    onChange={(event) =>
                      setStudentField("previousSchool", event.target.value)
                    }
                    placeholder="Optional"
                  />
                  <FieldError
                    message={getFieldError("student.previousSchool")}
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Emergency Contact Name</Label>
                  <Input
                    value={form.student.emergencyContactName || ""}
                    onChange={(event) =>
                      setStudentField(
                        "emergencyContactName",
                        event.target.value,
                      )
                    }
                  />
                  <FieldError
                    message={getFieldError("student.emergencyContactName")}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Emergency Contact Phone</Label>
                  <Input
                    value={form.student.emergencyContactPhone || ""}
                    onChange={(event) =>
                      setStudentField(
                        "emergencyContactPhone",
                        event.target.value,
                      )
                    }
                  />
                  <FieldError
                    message={getFieldError("student.emergencyContactPhone")}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Emergency Contact Relation</Label>
                  <Input
                    value={form.student.emergencyContactRelation || ""}
                    onChange={(event) =>
                      setStudentField(
                        "emergencyContactRelation",
                        event.target.value,
                      )
                    }
                  />
                  <FieldError
                    message={getFieldError("student.emergencyContactRelation")}
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Medical Notes</Label>
                  <Textarea
                    rows={4}
                    value={form.student.medicalNotes || ""}
                    onChange={(event) =>
                      setStudentField("medicalNotes", event.target.value)
                    }
                  />
                  <FieldError message={getFieldError("student.medicalNotes")} />
                </div>
                <div className="space-y-2">
                  <Label>Administrative Notes</Label>
                  <Textarea
                    rows={4}
                    value={form.student.notes || ""}
                    onChange={(event) =>
                      setStudentField("notes", event.target.value)
                    }
                  />
                  <FieldError message={getFieldError("student.notes")} />
                </div>
              </div>
            </ExpandableFormSection>

            <ExpandableFormSection
              sectionId="iemis"
              title="IEMIS Registration Details"
              description="Government-mandated demographic data submitted annually to the Integrated Education Management Information System."
              open={openSections.iemis}
              errorCount={getSectionErrorCount("iemis")}
              onToggle={toggleSection}
            >
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
                Federal Address
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Province</Label>
                  <Input
                    value={form.student.province || ""}
                    onChange={(event) =>
                      setStudentField("province", event.target.value)
                    }
                    placeholder="Province name"
                  />
                  <FieldError message={getFieldError("student.province")} />
                </div>
                <div className="space-y-2">
                  <Label>District</Label>
                  <Input
                    value={form.student.district || ""}
                    onChange={(event) =>
                      setStudentField("district", event.target.value)
                    }
                    placeholder="District name"
                  />
                  <FieldError message={getFieldError("student.district")} />
                </div>
                <div className="space-y-2">
                  <Label>Municipality</Label>
                  <Input
                    value={form.student.municipality || ""}
                    onChange={(event) =>
                      setStudentField("municipality", event.target.value)
                    }
                    placeholder="Municipality name"
                  />
                  <FieldError message={getFieldError("student.municipality")} />
                </div>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Ward Number</Label>
                  <Input
                    type="number"
                    min={1}
                    max={999}
                    value={form.student.wardNumber ?? ""}
                    onChange={(event) => {
                      const parsed = parseInt(event.target.value, 10);
                      setStudentField(
                        "wardNumber",
                        isNaN(parsed) ? undefined : parsed,
                      );
                    }}
                    placeholder="1 – 999"
                  />
                  <FieldError message={getFieldError("student.wardNumber")} />
                </div>
              </div>

              <p className="mb-3 mt-6 text-xs font-semibold uppercase tracking-widest text-slate-400">
                Demographics
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Caste / Ethnicity</Label>
                  <Select
                    value={form.student.casteEthnicity || NONE_VALUE}
                    onValueChange={(value) =>
                      setStudentField(
                        "casteEthnicity",
                        value === NONE_VALUE
                          ? undefined
                          : (value as StudentRecordStudentInput["casteEthnicity"]),
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_VALUE}>Not set</SelectItem>
                      {CASTE_ETHNICITY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError
                    message={getFieldError("student.casteEthnicity")}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mother Tongue</Label>
                  <Input
                    value={form.student.motherTongue || ""}
                    onChange={(event) =>
                      setStudentField("motherTongue", event.target.value)
                    }
                    placeholder="e.g. Nepali"
                  />
                  <FieldError message={getFieldError("student.motherTongue")} />
                </div>
                <div className="space-y-2">
                  <Label>Disability Type</Label>
                  <Select
                    value={form.student.disabilityType || NONE_VALUE}
                    onValueChange={(value) =>
                      setStudentField(
                        "disabilityType",
                        value === NONE_VALUE
                          ? undefined
                          : (value as StudentRecordStudentInput["disabilityType"]),
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_VALUE}>Not set</SelectItem>
                      {DISABILITY_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError
                    message={getFieldError("student.disabilityType")}
                  />
                </div>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Scholarship Type</Label>
                  <Select
                    value={form.student.scholarshipType || NONE_VALUE}
                    onValueChange={(value) =>
                      setStudentField(
                        "scholarshipType",
                        value === NONE_VALUE
                          ? undefined
                          : (value as StudentRecordStudentInput["scholarshipType"]),
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_VALUE}>Not set</SelectItem>
                      {SCHOLARSHIP_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError
                    message={getFieldError("student.scholarshipType")}
                  />
                </div>
                <div className="flex items-center gap-3 pt-7">
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <Checkbox
                      checked={form.student.hasEcdExperience ?? false}
                      onCheckedChange={(checked) =>
                        setStudentField("hasEcdExperience", checked === true)
                      }
                    />
                    Has ECD Experience
                  </label>
                </div>
              </div>
            </ExpandableFormSection>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-3 border-t bg-white px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500 sm:max-w-md">
            Only the core profile fields are required. Username/password can be
            left blank and generated automatically.
          </p>
          <div className="flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={submit}
              disabled={
                isPending ||
                isEnrollmentOptionsLoading ||
                Boolean(enrollmentOptionsError)
              }
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "create" ? "Create Record" : "Save Changes"}
            </Button>
          </div>
        </div>
      </DialogContent>

      <Dialog open={batchDialogOpen} onOpenChange={setBatchDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add Batch</DialogTitle>
            <DialogDescription>
              Create a batch and attach it directly to this student.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="space-y-2">
              <Label>
                Batch Name
                <RequiredAsterisk />
              </Label>
              <Input
                value={batchForm.name}
                onChange={(event) =>
                  setBatchForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                placeholder="Morning Batch"
              />
            </div>

            <div className="space-y-2">
              <Label>
                Academic Year
                <RequiredAsterisk />
              </Label>
              <Select
                value={batchForm.academicYearId || NONE_VALUE}
                onValueChange={(value) =>
                  setBatchForm((current) => ({
                    ...current,
                    academicYearId: value === NONE_VALUE ? "" : value,
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select academic year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_VALUE}>
                    Select academic year
                  </SelectItem>
                  {years.map((year) => (
                    <SelectItem key={year._id} value={year._id}>
                      {year.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>
                Course
                <RequiredAsterisk />
              </Label>
              <Select
                value={batchForm.courseId || NONE_VALUE}
                onValueChange={(value) =>
                  setBatchForm((current) => ({
                    ...current,
                    courseId: value === NONE_VALUE ? "" : value,
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_VALUE}>Select course</SelectItem>
                  {(coursesQuery.data ?? []).map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={batchForm.description}
                onChange={(event) =>
                  setBatchForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Optional note"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setBatchDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleCreateBatch}
              disabled={isCreatingBatch}
            >
              {isCreatingBatch && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Batch
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <GuardianManagerDialog
        open={guardianManagerOpen}
        onOpenChange={setGuardianManagerOpen}
      />
    </Dialog>
  );
}

// Read-only view for a past academic year — deliberately does NOT call
// studentRecordsApi.getById, which always returns the student's CURRENT
// live record regardless of which year is selected. Everything here comes
// from the already-fetched historical list row, so what's shown always
// matches what the roster says for that year.
function HistoricalStudentSummary({
  item,
  yearTitle,
}: {
  item: StudentRecordListItem;
  yearTitle?: string;
}) {
  const profile = item.profile;
  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-gradient-to-br from-slate-800 via-slate-900 to-black p-6 text-white shadow-lg">
        <div className="flex items-start gap-4">
          <Avatar className="size-16 shrink-0 ring-2 ring-white/20">
            <AvatarImage
              src={profile?.photoUrl || undefined}
              alt={item.fullname}
              className="object-cover"
            />
            <AvatarFallback className="text-lg">
              {item.fullname.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-semibold">{item.fullname}</h3>
              <Badge className={`border ${statusTone(profile?.status)}`}>
                {(profile?.enrollmentStatus || "unknown").toLowerCase()}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-slate-300">
              {profile?.admissionNumber || item.username}
              {yearTitle ? ` · ${yearTitle}` : ""}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-white/8 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-300">
              Class
            </p>
            <p className="mt-2 font-medium">
              {profile?.class?.name || "Not assigned"}
            </p>
          </div>
          <div className="rounded-2xl bg-white/8 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-300">
              Section
            </p>
            <p className="mt-2 font-medium">
              {profile?.section?.name || "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-white/8 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-300">
              Roll No.
            </p>
            <p className="mt-2 font-medium">{profile?.rollNumber || "—"}</p>
          </div>
          <div className="rounded-2xl bg-white/8 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-300">
              Batch
            </p>
            <p className="mt-2 font-medium">{profile?.batch?.name || "—"}</p>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Contact Details</CardTitle>
          <CardDescription>
            Current contact information — not tracked per academic year.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Phone
            </p>
            <p className="mt-1 text-sm text-slate-700">{item.phone || "—"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Email
            </p>
            <p className="mt-1 text-sm text-slate-700">{item.email || "—"}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Address
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {item.address || "—"}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
        Guardians, documents, and timeline entries aren&apos;t tracked per
        academic year, so they aren&apos;t shown on this historical view.
        Switch to the current academic year to see and edit the full record.
      </div>
    </div>
  );
}

function StudentDetailPanel({
  studentId,
  onEdit,
}: {
  studentId: string;
  onEdit: (record: StudentRecordDetail) => void;
}) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["student-record", studentId],
    queryFn: () => studentRecordsApi.getById(studentId),
    enabled: Boolean(studentId),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { data: optionalEnrollments, isLoading: isOptionalEnrollmentsLoading } =
    useQuery({
      queryKey: ["student-optional-subjects", studentId],
      queryFn: () => studentRecordsApi.getOptionalSubjects(studentId),
      enabled: Boolean(studentId),
      retry: false,
      refetchOnWindowFocus: false,
    });

  const classIdForCompulsory = data?.profile?.classId;
  const { data: compulsorySubjectsData, isLoading: isCompulsoryLoading } =
    useQuery({
      queryKey: ["compulsory-subjects", classIdForCompulsory],
      queryFn: () =>
        subjectApi.getAll({
          classId: classIdForCompulsory!,
          isCompulsory: true,
          isActive: true,
        }) as Promise<{
          subjects: Array<{
            _id: string;
            name: string;
            code: string;
            category: string;
            credits: number | null;
          }>;
        }>,
      enabled: Boolean(classIdForCompulsory),
      retry: false,
      refetchOnWindowFocus: false,
    });
  const compulsorySubjects = compulsorySubjectsData?.subjects ?? [];

  const [documentDraft, setDocumentDraft] = useState<StudentDocumentInput>({
    category: "admission",
    name: "",
    url: "",
    description: "",
  });
  const [timelineDraft, setTimelineDraft] = useState<StudentTimelineEntryInput>(
    {
      title: "",
      description: "",
      entryType: "note",
      category: "general",
      priority: "normal",
      occurredAt: new Date().toISOString().slice(0, 10),
      visibleToGuardian: true,
      isConfidential: false,
    },
  );

  useEffect(() => {
    setDocumentDraft({
      category: "admission",
      name: "",
      url: "",
      description: "",
    });
    setTimelineDraft({
      title: "",
      description: "",
      entryType: "note",
      category: "general",
      priority: "normal",
      occurredAt: new Date().toISOString().slice(0, 10),
      visibleToGuardian: true,
      isConfidential: false,
    });
  }, [studentId]);

  const addDocumentMutation = useMutation({
    mutationFn: () =>
      studentRecordsApi.addDocument(studentId, {
        ...documentDraft,
        name: documentDraft.name || "Uploaded document",
      }),
    onSuccess: (response) => {
      toast.success("Document added to vault");
      queryClient.invalidateQueries({ queryKey: ["student-records"] });
      queryClient.setQueryData(["student-record", studentId], response);
      setDocumentDraft({
        category: "admission",
        name: "",
        url: "",
        description: "",
      });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const addTimelineMutation = useMutation({
    mutationFn: () =>
      studentRecordsApi.addTimelineEntry(studentId, {
        ...timelineDraft,
        occurredAt: timelineDraft.occurredAt
          ? new Date(timelineDraft.occurredAt).toISOString()
          : undefined,
      }),
    onSuccess: (response) => {
      toast.success("Timeline entry added");
      queryClient.invalidateQueries({ queryKey: ["student-records"] });
      queryClient.setQueryData(["student-record", studentId], response);
      setTimelineDraft({
        title: "",
        description: "",
        entryType: "note",
        category: "general",
        priority: "normal",
        occurredAt: new Date().toISOString().slice(0, 10),
        visibleToGuardian: true,
        isConfidential: false,
      });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  if (isLoading || !data) {
    return (
      <div className="flex h-full items-center justify-center rounded-[28px] border border-slate-200 bg-white">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-[28px] border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 p-6 text-white shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
                <UserRound className="h-7 w-7 text-sky-200" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-2xl font-semibold">
                    {data.student.fullname}
                  </h3>
                  <Badge
                    className={`border ${statusTone(data.profile?.status)}`}
                  >
                    {data.profile?.status || "profile pending"}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-slate-300">
                  {data.profile?.admissionNumber || "No admission number"} ·{" "}
                  {data.student.username}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl bg-white/8 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-300">
                  Class
                </p>
                <p className="mt-2 font-medium">
                  {data.profile?.class?.name || "Not assigned"}
                </p>
              </div>
              <div className="rounded-2xl bg-white/8 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-300">
                  Guardians
                </p>
                <p className="mt-2 font-medium">{data.stats.guardianCount}</p>
              </div>
              <div className="rounded-2xl bg-white/8 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-300">
                  Documents
                </p>
                <p className="mt-2 font-medium">{data.stats.documentCount}</p>
              </div>
              <div className="rounded-2xl bg-white/8 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-300">
                  Profile completeness
                </p>
                <p className="mt-2 font-medium">
                  {data.profile?.completion || 0}%
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              className="bg-white text-slate-900 hover:bg-slate-100"
              onClick={() => onEdit(data)}
            >
              Edit Record
            </Button>
          </div>
        </div>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="w-full justify-start gap-2 rounded-2xl border border-slate-200 bg-white p-1">
          <TabsTrigger value="profile" className="flex-none px-4">
            Profile
          </TabsTrigger>
          <TabsTrigger value="academics" className="flex-none px-4">
            Academics
          </TabsTrigger>
          <TabsTrigger value="examinations" className="flex-none px-4">
            Examinations
          </TabsTrigger>
          <TabsTrigger value="guardians" className="flex-none px-4">
            Guardians
          </TabsTrigger>
          <TabsTrigger value="documents" className="flex-none px-4">
            Document Vault
          </TabsTrigger>
          <TabsTrigger value="timeline" className="flex-none px-4">
            Lifecycle Timeline
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-5">
          <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
            <Card className="py-0">
              <CardHeader className="border-b py-5">
                <CardTitle>Student master profile</CardTitle>
                <CardDescription>
                  Core identification, enrollment, and health data for
                  day-to-day MIS use.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5 py-5 md:grid-cols-2">
                {[
                  ["Phone", data.student.phone],
                  ["Email", data.student.email || "Not set"],
                  ["Address", data.student.address || "Not set"],
                  ["Academic year", data.profile?.academicYear || "Not set"],
                  ["Batch", data.profile?.batch?.name || "Not set"],
                  ["Section", data.profile?.section?.name || "Not set"],
                  [
                    "Admission number",
                    data.profile?.admissionNumber || "Not set",
                  ],
                  ["Roll number", data.profile?.rollNumber || "Not set"],
                  ["Date of birth", formatDate(data.profile?.dateOfBirth)],
                  ["Admission date", formatDate(data.profile?.admissionDate)],
                  ["Joined on", formatDate(data.profile?.joinedOn)],
                  ["Exit date", formatDate(data.profile?.exitDate)],
                  ["Exit reason", data.profile?.exitReason || "Not set"],
                  ["Gender", data.profile?.gender || "Not set"],
                  ["Blood group", data.profile?.bloodGroup || "Not set"],
                  ["Nationality", data.profile?.nationality || "Not set"],
                  ["Religion", data.profile?.religion || "Not set"],
                  [
                    "Caste / Ethnicity",
                    data.profile?.casteEthnicity || "Not set",
                  ],
                  [
                    "Identification number",
                    data.profile?.identificationNumber || "Not set",
                  ],
                  [
                    "Previous school",
                    data.profile?.previousSchool || "Not set",
                  ],
                  ["House", data.profile?.house || "Not set"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
                      {label}
                    </p>
                    <p className="mt-2 text-sm text-slate-900">{value}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="space-y-5">
              <Card className="py-0">
                <CardHeader className="border-b py-5">
                  <CardTitle className="flex items-center gap-2">
                    <HeartPulse className="h-4 w-4 text-rose-500" />
                    Health and risk
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 py-5">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
                      Medical notes
                    </p>
                    <p className="mt-2 text-sm text-slate-700">
                      {data.profile?.medicalNotes ||
                        "No medical notes recorded."}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
                      Allergies
                    </p>
                    <p className="mt-2 text-sm text-slate-700">
                      {data.profile?.allergies?.length
                        ? data.profile.allergies.join(", ")
                        : "No allergies recorded"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
                      Medications
                    </p>
                    <p className="mt-2 text-sm text-slate-700">
                      {data.profile?.medications?.length
                        ? data.profile.medications.join(", ")
                        : "No medications recorded"}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="py-0">
                <CardHeader className="border-b py-5">
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-sky-600" />
                    Emergency contact
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 py-5 text-sm text-slate-700">
                  <p>{data.profile?.emergencyContactName || "Not set"}</p>
                  <p>
                    {data.profile?.emergencyContactPhone || "No phone recorded"}
                  </p>
                  <p>
                    {data.profile?.emergencyContactRelation ||
                      "No relation recorded"}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="academics" className="space-y-5">
          <div className="grid gap-5 xl:grid-cols-2">
            <Card className="py-0">
              <CardHeader className="border-b py-5">
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-sky-600" />
                  Compulsory Subjects
                </CardTitle>
                <CardDescription>
                  All students in this class take these subjects automatically.
                </CardDescription>
              </CardHeader>
              <CardContent className="py-5">
                {isCompulsoryLoading ? (
                  <p className="flex items-center gap-2 text-sm text-slate-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading…
                  </p>
                ) : !data?.profile?.classId ? (
                  <p className="text-sm text-slate-400">No class assigned.</p>
                ) : compulsorySubjects.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No compulsory subjects configured for this class.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {compulsorySubjects.map((subject) => (
                      <li
                        key={subject._id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        <div>
                          <p className="text-sm font-medium">{subject.name}</p>
                          <p className="text-xs text-slate-400">
                            {subject.code} · {subject.category}
                          </p>
                        </div>
                        {subject.credits != null && (
                          <Badge className="border bg-white text-slate-600">
                            {subject.credits} cr
                          </Badge>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="py-0">
              <CardHeader className="border-b py-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-violet-500" />
                      Optional Subjects
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Subjects this student chose. Edit the record to change
                      enrollment.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="py-5">
                {isOptionalEnrollmentsLoading ? (
                  <p className="flex items-center gap-2 text-sm text-slate-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading…
                  </p>
                ) : !optionalEnrollments || optionalEnrollments.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-400">
                    No optional subjects enrolled. Use Edit Record → Enrollment
                    to assign them.
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {optionalEnrollments.map((enrollment) => (
                      <li
                        key={enrollment.subjectId}
                        className="flex items-center justify-between rounded-lg border border-violet-100 bg-violet-50/50 px-3 py-2"
                      >
                        <div>
                          <p className="text-sm font-medium">
                            {enrollment.subject.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {enrollment.subject.code} ·{" "}
                            {enrollment.academicYear}
                          </p>
                        </div>
                        {enrollment.subject.credits != null && (
                          <Badge className="border border-violet-200 bg-white text-violet-700">
                            {enrollment.subject.credits} cr
                          </Badge>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="examinations">
          <StudentExamTab
            studentId={studentId}
            studentName={data.student.fullname}
            studentProfile={data.profile}
          />
        </TabsContent>

        <TabsContent value="guardians" className="space-y-5">
          <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
            <Card className="py-0">
              <CardHeader className="border-b py-5">
                <CardTitle>Guardian network</CardTitle>
                <CardDescription>
                  Multiple guardians can be linked to one student, and the same
                  guardian can be shared across siblings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 py-5">
                {data.guardians.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                    No guardians linked yet. Create guardians separately, then
                    link them via Edit Record.
                  </div>
                )}
                {data.guardians.map((guardian) => (
                  <div
                    key={guardian.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-slate-900">
                        {guardian.fullName}
                      </p>
                      <Badge className="border bg-white text-slate-700">
                        {guardian.relationship}
                      </Badge>
                      {guardian.isPrimary && (
                        <Badge className="border border-sky-200 bg-sky-50 text-sky-700">
                          Primary
                        </Badge>
                      )}
                      {guardian.isEmergencyContact && (
                        <Badge className="border border-emerald-200 bg-emerald-50 text-emerald-700">
                          Emergency
                        </Badge>
                      )}
                    </div>
                    <div className="mt-3 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
                      <p>{guardian.phone}</p>
                      <p>{guardian.email || "No email"}</p>
                      <p>{guardian.occupation || "No occupation"}</p>
                      <p>{guardian.address || "No address"}</p>
                    </div>
                    <p className="mt-3 text-xs text-slate-500">
                      Linked students: {guardian.linkedStudentsCount}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="py-0">
              <CardHeader className="border-b py-5">
                <CardTitle>Sibling connections</CardTitle>
                <CardDescription>
                  Students connected through shared guardian links.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 py-5">
                {data.siblings.length === 0 && (
                  <p className="text-sm text-slate-500">
                    No sibling linkage detected yet.
                  </p>
                )}
                {data.siblings.map((sibling) => (
                  <div
                    key={sibling.id}
                    className="rounded-2xl border border-slate-200 px-4 py-4"
                  >
                    <p className="font-medium text-slate-900">
                      {sibling.fullname}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {sibling.admissionNumber || "No admission"} ·{" "}
                      {sibling.class?.name || "No class"}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="documents" className="space-y-5">
          <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            <Card className="py-0">
              <CardHeader className="border-b py-5">
                <CardTitle>Student document vault</CardTitle>
                <CardDescription>
                  Store admission papers, IDs, certificates, health documents,
                  and transfer papers in one searchable vault.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 py-5">
                {data.documents.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                    No files uploaded yet.
                  </div>
                )}
                {data.documents.map((document) => (
                  <div
                    key={document.id}
                    className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 md:flex-row md:items-center md:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-slate-900">
                          {document.name}
                        </p>
                        <Badge className="border bg-white text-slate-700">
                          {document.category}
                        </Badge>
                      </div>
                      <p className="mt-2 text-sm text-slate-500">
                        Uploaded {formatDate(document.uploadedAt)}{" "}
                        {document.fileType ? `· ${document.fileType}` : ""}{" "}
                        {document.fileSize
                          ? `· ${formatBytes(document.fileSize)}`
                          : ""}
                      </p>
                      {document.description && (
                        <p className="mt-2 text-sm text-slate-600">
                          {document.description}
                        </p>
                      )}
                    </div>
                    <a
                      href={document.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                      Open file
                    </a>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="py-0">
              <CardHeader className="border-b py-5">
                <CardTitle className="flex items-center gap-2">
                  <FolderUp className="h-4 w-4 text-sky-600" />
                  Upload document
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 py-5">
                <FileUpload
                  allowMultiple={false}
                  onUploadComplete={(url, name, size, type) =>
                    setDocumentDraft((current) => ({
                      ...current,
                      url,
                      name,
                      fileSize: size,
                      fileType: type,
                    }))
                  }
                />
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select
                    value={documentDraft.category}
                    onValueChange={(value) =>
                      setDocumentDraft((current) => ({
                        ...current,
                        category: value,
                      }))
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        "admission",
                        "identity",
                        "medical",
                        "certificate",
                        "transfer",
                        "other",
                      ].map((item) => (
                        <SelectItem key={item} value={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>File name</Label>
                  <Input
                    value={documentDraft.name}
                    onChange={(event) =>
                      setDocumentDraft((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    rows={3}
                    value={documentDraft.description || ""}
                    onChange={(event) =>
                      setDocumentDraft((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={() => {
                    if (!documentDraft.url) {
                      toast.error("Upload a file first");
                      return;
                    }
                    addDocumentMutation.mutate();
                  }}
                  disabled={addDocumentMutation.isPending}
                >
                  {addDocumentMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Add to Vault
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-5">
          <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            <Card className="py-0">
              <CardHeader className="border-b py-5">
                <CardTitle>From entry to exit</CardTitle>
                <CardDescription>
                  Admissions, notes, document uploads, status changes,
                  interventions, and other lifecycle milestones appear here.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 py-5">
                {data.timeline.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                    No timeline entries yet.
                  </div>
                )}
                {data.timeline.map((entry) => (
                  <div
                    key={entry.id}
                    className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-slate-900">
                        {entry.title}
                      </p>
                      <Badge
                        className={`border ${priorityTone(entry.priority)}`}
                      >
                        {entry.priority}
                      </Badge>
                      <Badge className="border bg-slate-50 text-slate-700">
                        {entry.category}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm text-slate-500">
                      {formatDate(entry.occurredAt)} · {entry.entryType}
                    </p>
                    {entry.description && (
                      <p className="mt-3 text-sm leading-6 text-slate-700">
                        {entry.description}
                      </p>
                    )}
                    {entry.isConfidential && (
                      <p className="mt-3 text-xs font-medium uppercase tracking-[0.14em] text-rose-600">
                        Confidential
                      </p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="py-0">
              <CardHeader className="border-b py-5">
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  Add timeline entry
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 py-5">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input
                    value={timelineDraft.title}
                    onChange={(event) =>
                      setTimelineDraft((current) => ({
                        ...current,
                        title: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Entry type</Label>
                    <Input
                      value={timelineDraft.entryType}
                      onChange={(event) =>
                        setTimelineDraft((current) => ({
                          ...current,
                          entryType: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select
                      value={timelineDraft.category}
                      onValueChange={(value) =>
                        setTimelineDraft((current) => ({
                          ...current,
                          category: value,
                        }))
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[
                          "general",
                          "administrative",
                          "academic",
                          "medical",
                          "communication",
                          "discipline",
                        ].map((item) => (
                          <SelectItem key={item} value={item}>
                            {item}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Priority</Label>
                    <Select
                      value={timelineDraft.priority || "normal"}
                      onValueChange={(value) =>
                        setTimelineDraft((current) => ({
                          ...current,
                          priority:
                            value as StudentTimelineEntryInput["priority"],
                        }))
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">low</SelectItem>
                        <SelectItem value="normal">normal</SelectItem>
                        <SelectItem value="high">high</SelectItem>
                        <SelectItem value="urgent">urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Occurred on</Label>
                    <DualDateInput
                      value={timelineDraft.occurredAt || ""}
                      onChange={(value) =>
                        setTimelineDraft((current) => ({
                          ...current,
                          occurredAt: value,
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    rows={4}
                    value={timelineDraft.description || ""}
                    onChange={(event) =>
                      setTimelineDraft((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="flex flex-wrap gap-5">
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    <Checkbox
                      checked={timelineDraft.visibleToGuardian}
                      onCheckedChange={(checked) =>
                        setTimelineDraft((current) => ({
                          ...current,
                          visibleToGuardian: checked === true,
                        }))
                      }
                    />
                    Visible to guardians
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    <Checkbox
                      checked={timelineDraft.isConfidential}
                      onCheckedChange={(checked) =>
                        setTimelineDraft((current) => ({
                          ...current,
                          isConfidential: checked === true,
                        }))
                      }
                    />
                    Confidential
                  </label>
                </div>
                <Button
                  className="w-full"
                  onClick={() => {
                    if (!timelineDraft.title.trim()) {
                      toast.error("Timeline title is required");
                      return;
                    }
                    addTimelineMutation.mutate();
                  }}
                  disabled={addTimelineMutation.isPending}
                >
                  {addTimelineMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Add Timeline Entry
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function StudentRecordsView({
  focusStudentId,
  onFocusConsumed,
}: {
  focusStudentId?: string;
  onFocusConsumed?: () => void;
} = {}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [classFilter, setClassFilter] = useState("all");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const { user } = useAuth();
  const { selectedYear: globalSelectedYear, isViewingCurrent } = useAcademicYearContext();
  const canManageStudents = user?.role === "principal" || (user?.permissions || []).includes("users:manage");
  // Past-year rosters are read-only: editing/creating/bulk actions always act
  // on a student's live record, which would be misleading (and would silently
  // write to the CURRENT year) while browsing history. This only adds the
  // year gate — it doesn't change who was already allowed to see these
  // actions (Bulk Upload / New Student Record have no permission check of
  // their own; Bulk Reset Passwords is separately gated on canManageStudents
  // below, unchanged from before).
  const canEditRecords = isViewingCurrent;
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"create" | "edit">("create");
  const [editingRecord, setEditingRecord] =
    useState<StudentRecordDetail | null>(null);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [bulkResetOpen, setBulkResetOpen] = useState(false);
  const debouncedSearch = useDebounce(search.trim(), 1500);
  const shouldFetchStudents =
    debouncedSearch.length > 0 ||
    classFilter !== "all" ||
    Boolean(focusStudentId) ||
    !isViewingCurrent;

  // Scoped to the globally-selected year so same-named classes from other
  // years (e.g. a prior batch's "PCL in G.m 1st Year") don't show up
  // indistinguishably in this dropdown — it has no year label of its own.
  const { data: directoryClassesData } = useClasses({
    isActive: true,
    academicYear: globalSelectedYear?.title,
  });
  const directoryClasses = directoryClassesData?.classes ?? [];

  // The previously-picked class may not exist in the newly-selected year —
  // drop back to "All classes" rather than silently filtering on a stale id.
  useEffect(() => {
    setClassFilter("all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalSelectedYear?._id]);

  const statsFilters = {
    limit: 1,
  };

  const listFilters = {
    sortBy: "classRoll" as const,
    search: debouncedSearch || undefined,
    limit: classFilter !== "all" ? 100 : 10,
    status:
      status === "all"
        ? undefined
        : (status as StudentRecordStudentInput["status"]),
    classId: classFilter !== "all" ? classFilter : undefined,
    studentId: focusStudentId || undefined,
    // Only sent for a past year — the current year keeps hitting the same
    // (unfiltered-by-year) request shape it always has.
    academicYearId: !isViewingCurrent ? globalSelectedYear?._id : undefined,
  };

  const { data: statsData } = useQuery({
    queryKey: ["student-records", "stats", statsFilters],
    queryFn: () => studentRecordsApi.getAll(statsFilters),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { data: listData, isLoading: isListLoading } = useQuery({
    queryKey: ["student-records", "list", listFilters],
    queryFn: () => studentRecordsApi.getAll(listFilters),
    enabled: shouldFetchStudents,
    retry: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!listData?.items?.length) {
      setSelectedStudentId("");
      return;
    }

    const stillExists = listData.items.some(
      (item) => item.id === selectedStudentId,
    );
    if (!selectedStudentId || !stillExists) {
      setSelectedStudentId(listData.items[0].id);
    }
  }, [listData, selectedStudentId]);

  useEffect(() => {
    if (!focusStudentId) return;
    setSelectedStudentId(focusStudentId);
    onFocusConsumed?.();
  }, [focusStudentId, onFocusConsumed]);

  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.12),_transparent_35%),linear-gradient(180deg,_#ffffff,_#f8fafc)] p-6 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-center gap-3 text-slate-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 ring-1 ring-sky-100">
              <FileStack className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold">Student Records</h2>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canManageStudents && canEditRecords && (
              <Button variant="outline" onClick={() => setBulkResetOpen(true)}>
                <KeyRound className="h-4 w-4" />
                Bulk Reset Passwords
              </Button>
            )}
            {canEditRecords && (
              <>
                <Button variant="outline" onClick={() => setBulkUploadOpen(true)}>
                  <FolderUp className="h-4 w-4" />
                  Bulk Upload
                </Button>
                <Button
                  className="bg-slate-900 text-white hover:bg-slate-800"
                  onClick={() => {
                    setEditorMode("create");
                    setEditingRecord(null);
                    setEditorOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  New Student Record
                </Button>
              </>
            )}
          </div>
        </div>

        {!isViewingCurrent && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <History className="h-4 w-4 shrink-0" />
            <span>
              Viewing historical records for{" "}
              <strong>{globalSelectedYear?.title}</strong> — this reflects each
              student&apos;s placement that year and is read-only. Switch to
              the current academic year to make changes.
            </span>
          </div>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <MetricCard
            label="Students"
            value={statsData?.summary.totalStudents || 0}
            accent="text-slate-900"
          />
          <MetricCard
            label="Active"
            value={statsData?.summary.activeStudents || 0}
            accent="text-sky-700"
          />
          <MetricCard
            label="Profiles Ready"
            value={statsData?.summary.profilesCompleted || 0}
            accent="text-emerald-700"
          />
          <MetricCard
            label="Documents"
            value={statsData?.summary.totalDocuments || 0}
            accent="text-amber-700"
          />
          <MetricCard
            label="Needs Attention"
            value={Math.max(
              0,
              (statsData?.summary.totalStudents || 0) -
                (statsData?.summary.profilesCompleted || 0),
            )}
            accent="text-rose-700"
          />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="min-h-[860px] overflow-hidden py-0">
          <CardHeader className="border-b bg-white/80 py-5">
            <CardTitle className="flex items-center gap-2">
              <UsersRound className="h-4 w-4 text-sky-600" />
              Student Directory
            </CardTitle>
            <CardDescription>
              Search and open student records from the live MIS roster.
            </CardDescription>
            <div className="grid gap-3 pt-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name, phone, username, admission no."
                  className="pl-9"
                />
              </div>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="pending_admission">
                    Pending Admission
                  </SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="graduated">Graduated</SelectItem>
                  <SelectItem value="transferred">Transferred</SelectItem>
                  <SelectItem value="withdrawn">Withdrawn</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <Select value={classFilter} onValueChange={setClassFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All classes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All classes</SelectItem>
                  {directoryClasses.map((c) => {
                    const parent =
                      c.parentClass && typeof c.parentClass === "object"
                        ? c.parentClass
                        : null;
                    const label = parent
                      ? `${parent.name} — ${c.name}`
                      : c.name;
                    return (
                      <SelectItem key={c._id} value={c._id}>
                        {label}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>

          <ScrollArea className="h-[720px]">
            <CardContent className="space-y-3 py-5">
              {!shouldFetchStudents && (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center">
                  <Search className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-3 text-sm font-medium text-slate-700">
                    Search by name or pick a class
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Type a name (up to 10 matches) or filter by class to see
                    every student in it.
                  </p>
                </div>
              )}

              {shouldFetchStudents && isListLoading && (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                </div>
              )}

              {shouldFetchStudents &&
                !isListLoading &&
                listData?.items.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center">
                    <GraduationCap className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-3 text-sm font-medium text-slate-700">
                      No student records found
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      Try a different name or refine your filters.
                    </p>
                  </div>
                )}

              {listData?.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedStudentId(item.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    selectedStudentId === item.id
                      ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Avatar className="size-9 shrink-0">
                        <AvatarImage
                          src={item.profile?.photoUrl || undefined}
                          alt={item.fullname}
                          className="object-cover"
                        />
                        <AvatarFallback className="text-xs">
                          {item.fullname.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{item.fullname}</p>
                        <p
                          className={`mt-1 text-sm ${
                            selectedStudentId === item.id
                              ? "text-slate-300"
                              : "text-slate-500"
                          }`}
                        >
                          {item.profile?.admissionNumber || item.username}
                        </p>
                      </div>
                    </div>
                    <Badge
                      className={`border ${
                        selectedStudentId === item.id
                          ? "border-white/15 bg-white/10 text-white"
                          : statusTone(item.profile?.status)
                      }`}
                    >
                      {item.isHistorical
                        ? (item.profile?.enrollmentStatus || "unknown").toLowerCase()
                        : item.profile?.status || "pending"}
                    </Badge>
                  </div>

                  <div
                    className={`mt-4 grid grid-cols-2 gap-3 text-xs ${
                      selectedStudentId === item.id
                        ? "text-slate-200"
                        : "text-slate-500"
                    }`}
                  >
                    <div>
                      <p className="uppercase tracking-[0.16em]">Class</p>
                      <p className="mt-1 text-sm">
                        {item.profile?.class?.name || "Not assigned"}
                        {item.profile?.section?.name
                          ? ` / ${item.profile.section.name}`
                          : ""}
                      </p>
                    </div>
                    <div>
                      <p className="uppercase tracking-[0.16em]">
                        {item.isHistorical ? "Roll No." : "Completion"}
                      </p>
                      <p className="mt-1 text-sm">
                        {item.isHistorical
                          ? item.profile?.rollNumber || "—"
                          : `${item.profile?.completion || 0}%`}
                      </p>
                    </div>
                  </div>

                  {!item.isHistorical && (
                    <div
                      className={`mt-4 flex flex-wrap gap-2 text-xs ${
                        selectedStudentId === item.id
                          ? "text-slate-200"
                          : "text-slate-500"
                      }`}
                    >
                      <span>{item.profile?.guardianCount || 0} guardians</span>
                      <span>•</span>
                      <span>{item.profile?.documentCount || 0} docs</span>
                      <span>•</span>
                      <span>{item.profile?.timelineCount || 0} events</span>
                    </div>
                  )}
                </button>
              ))}
            </CardContent>
          </ScrollArea>
        </Card>

        {!shouldFetchStudents ? (
          <Card className="min-h-[860px] items-center justify-center border-dashed py-0">
            <CardContent className="flex h-full min-h-[860px] flex-col items-center justify-center text-center">
              <Search className="h-10 w-10 text-slate-400" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                Search for a student
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-500">
                Enter a student name to open their record and review guardians,
                documents, and timeline.
              </p>
            </CardContent>
          </Card>
        ) : !selectedStudentId ? (
          <Card className="min-h-[860px] items-center justify-center border-dashed py-0">
            <CardContent className="flex h-full min-h-[860px] flex-col items-center justify-center text-center">
              <AlertTriangle className="h-10 w-10 text-amber-500" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                Select a student record
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-500">
                Open a student from the directory to review their full record,
                guardians, documents, and timeline.
              </p>
            </CardContent>
          </Card>
        ) : !isViewingCurrent ? (
          (() => {
            const historicalItem = listData?.items.find(
              (i) => i.id === selectedStudentId,
            );
            return historicalItem ? (
              <HistoricalStudentSummary
                item={historicalItem}
                yearTitle={globalSelectedYear?.title}
              />
            ) : null;
          })()
        ) : (
          <StudentDetailPanel
            studentId={selectedStudentId}
            onEdit={(record) => {
              setEditorMode("edit");
              setEditingRecord(record);
              setEditorOpen(true);
            }}
          />
        )}
      </div>

      <StudentRecordEditorDialog
        open={editorOpen}
        mode={editorMode}
        initialRecord={editingRecord}
        onOpenChange={setEditorOpen}
      />

      <BulkUploadDialog
        open={bulkUploadOpen}
        onOpenChange={setBulkUploadOpen}
      />

      <BulkPasswordResetDialog
        open={bulkResetOpen}
        onOpenChange={setBulkResetOpen}
        items={listData?.items ?? []}
      />
    </div>
  );
}
