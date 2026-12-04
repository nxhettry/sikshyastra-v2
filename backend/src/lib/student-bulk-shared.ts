import { z } from "zod";
import { getCurrentSchoolId } from "./tenant-context";

// Shared building blocks for the two student bulk-upload pipelines:
//  - student-records.service.ts (Mode 1: "Pending Admission")
//  - accounting.bulk-admission.service.ts (Mode 2: "Direct Admission")
// Both parse the same spreadsheet-shaped rows, resolve the same
// AcademicYear/Batch/Class/Section hierarchy by name, and share the same
// core per-row field validation — kept here once so the two modes can never
// silently drift apart.

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const USERNAME_REGEX = /^[a-z0-9._-]+$/i;

// Every cell is kept as a loose string (Excel hands us numbers for
// phone/ward/roll, blanks as undefined) so per-row validation errors can be
// surfaced in the service instead of rejecting the whole upload with one 400.
export const bulkCell = z.preprocess((value) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return String(value);
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : undefined;
}, z.string().max(1000).optional());

// The field set common to both import modes. Mode-specific fields
// (admissionDate/outstandingBalance for direct admission) are added via
// `.extend()` on top of this in accounting.dto.ts.
export const baseBulkStudentRowSchema = z.object({
  rowNumber: z.coerce.number().int().min(1),
  fullname: bulkCell,
  phone: bulkCell,
  email: bulkCell,
  academicYear: bulkCell,
  className: bulkCell,
  sectionName: bulkCell,
  batchName: bulkCell,
  rollNumber: bulkCell,
  admissionNumber: bulkCell,
  dateOfBirth: bulkCell,
  gender: bulkCell,
  bloodGroup: bulkCell,
  nationality: bulkCell,
  religion: bulkCell,
  casteEthnicity: bulkCell,
  motherTongue: bulkCell,
  disabilityType: bulkCell,
  scholarshipType: bulkCell,
  province: bulkCell,
  district: bulkCell,
  municipality: bulkCell,
  wardNumber: bulkCell,
  identificationNumber: bulkCell,
  previousSchool: bulkCell,
  address: bulkCell,
  emergencyContactName: bulkCell,
  emergencyContactPhone: bulkCell,
  emergencyContactRelation: bulkCell,
  medicalNotes: bulkCell,
  notes: bulkCell,
  username: bulkCell,
  password: bulkCell,
});

export type BaseBulkStudentRow = z.infer<typeof baseBulkStudentRowSchema>;

export const buildDefaultPassword = (phone: string) => {
  const lastDigits = phone.replace(/\D/g, "").slice(-4) || "1234";
  return `Stu@${lastDigits}`;
};

export const normalizeLookupKey = (value: string) =>
  value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");

const buildEnumResolver = (options: { value: string; label: string }[]) => {
  const map = new Map<string, string>();
  for (const option of options) {
    map.set(normalizeLookupKey(option.value), option.value);
    map.set(normalizeLookupKey(option.label), option.value);
  }
  return (input?: string | null): { ok: boolean; value: string | null } => {
    if (!input) return { ok: true, value: null };
    const hit = map.get(normalizeLookupKey(input));
    return hit ? { ok: true, value: hit } : { ok: false, value: null };
  };
};

// Enum columns accept either the stored value ("DALIT") or the human label
// ("Dalit") from the spreadsheet, matched case/punctuation-insensitively.
export const BULK_GENDER_OPTIONS = ["male", "female", "other"];
export const BULK_CASTE_OPTIONS = [
  { value: "DALIT", label: "Dalit" },
  { value: "JANAJATI", label: "Janajati" },
  { value: "BRAHMIN_CHHETRI", label: "Brahmin / Chhetri" },
  { value: "MADHESI", label: "Madhesi" },
  { value: "MUSLIM", label: "Muslim" },
  { value: "OTHER", label: "Other" },
];
export const BULK_DISABILITY_OPTIONS = [
  { value: "NONE", label: "None" },
  { value: "PHYSICAL", label: "Physical" },
  { value: "VISUAL", label: "Visual" },
  { value: "HEARING", label: "Hearing" },
  { value: "INTELLECTUAL", label: "Intellectual" },
  { value: "MULTIPLE", label: "Multiple" },
];
export const BULK_SCHOLARSHIP_OPTIONS = [
  { value: "NONE", label: "None" },
  { value: "DALIT", label: "Dalit" },
  { value: "FEMALE", label: "Female" },
  { value: "MARGINALIZED", label: "Marginalized" },
  { value: "MARTYR_CHILD", label: "Martyr's Child" },
  { value: "MERIT_BASED", label: "Merit Based" },
];

export const resolveCasteEnum = buildEnumResolver(BULK_CASTE_OPTIONS);
export const resolveDisabilityEnum = buildEnumResolver(BULK_DISABILITY_OPTIONS);
export const resolveScholarshipEnum = buildEnumResolver(BULK_SCHOLARSHIP_OPTIONS);

export interface BulkFieldError {
  field: string;
  message: string;
  /** Set when the error is "this hierarchy name doesn't exist yet" rather
   * than a real data problem — lets callers separate rows blocked only on
   * missing AcademicYear/Batch/Class/Section from rows with real errors. */
  code?:
    | "MISSING_ACADEMIC_YEAR"
    | "MISSING_BATCH"
    | "MISSING_CLASS"
    | "MISSING_SECTION";
}

// The subset of context needed to resolve AcademicYear/Batch/Class/Section
// names — everything computeMissingHierarchyDiff and the name-lookup part of
// validateStudentCoreFields actually touch. Split out so the academic-hierarchy
// feature's read-only "diff" endpoint can load just these 3 queries instead of
// the full uniqueness-check context (which also hits User/StudentProfile).
export interface HierarchyLookupContext {
  mainClassByName: Map<string, string[]>;
  sectionsByParent: Map<string, Map<string, string[]>>;
  batchByName: Map<string, string[]>;
  yearByName: Map<string, string>;
}

export interface StudentBulkContext extends HierarchyLookupContext {
  existingUsernames: Set<string>;
  existingPhones: Set<string>;
  existingEmails: Set<string>;
  existingAdmissions: Set<string>;
  // Raw rows behind the by-name maps above, kept for computeMissingHierarchyDiff.
  classes: Array<{ id: string; name: string; parentClass: string | null }>;
  batches: Array<{ id: string; name: string; academicYear: string }>;
  years: Array<{ title: string; englishStartDate: Date }>;
  // Resolved academic-year title -> its englishStartDate, used by the direct-admission
  // mode to default a blank admission date to "the first day of the row's academic year".
  yearStartDateByTitle: Map<string, Date>;
}

export type HierarchyLookupRow = Pick<
  BaseBulkStudentRow,
  "academicYear" | "className" | "sectionName" | "batchName"
>;

/**
 * Loads just the AcademicYear/Batch/Class name-lookup maps (3 queries) — the
 * cheap subset of loadStudentBulkContext used by the read-only hierarchy-diff
 * endpoint, which is expected to be called often (e.g. on every re-upload)
 * and has no need for the uniqueness-check queries.
 */
export async function loadHierarchyLookupContext(db: any): Promise<HierarchyLookupContext> {
  const [classes, batches, years] = await Promise.all([
    db.class.findMany({
      where: { isActive: true },
      select: { id: true, name: true, parentClass: true },
    }),
    db.batch.findMany({ where: { isActive: true }, select: { id: true, name: true } }),
    db.academicYear.findMany({ select: { title: true } }),
  ]);

  return buildHierarchyLookupMaps(classes, batches, years);
}

function buildHierarchyLookupMaps(
  classes: Array<{ id: string; name: string; parentClass: string | null }>,
  batches: Array<{ id: string; name: string }>,
  years: Array<{ title: string }>,
): HierarchyLookupContext {
  const mainClassByName = new Map<string, string[]>();
  const sectionsByParent = new Map<string, Map<string, string[]>>();
  for (const cls of classes) {
    const key = normalizeLookupKey(cls.name);
    if (!cls.parentClass) {
      mainClassByName.set(key, [...(mainClassByName.get(key) || []), cls.id]);
    } else {
      let inner = sectionsByParent.get(cls.parentClass);
      if (!inner) {
        inner = new Map();
        sectionsByParent.set(cls.parentClass, inner);
      }
      inner.set(key, [...(inner.get(key) || []), cls.id]);
    }
  }

  const batchByName = new Map<string, string[]>();
  for (const batch of batches) {
    const key = normalizeLookupKey(batch.name);
    batchByName.set(key, [...(batchByName.get(key) || []), batch.id]);
  }

  const yearByName = new Map<string, string>();
  for (const year of years) {
    yearByName.set(normalizeLookupKey(year.title), year.title);
  }

  return { mainClassByName, sectionsByParent, batchByName, yearByName };
}

/**
 * Resolves the reference data + uniqueness sets needed to validate an entire
 * upload using a *fixed* number of queries (independent of row count) so the
 * hot path never degrades into N+1. Shared by both bulk-import modes.
 */
export async function loadStudentBulkContext(
  db: any,
  rows: BaseBulkStudentRow[],
): Promise<StudentBulkContext> {
  const schoolId = getCurrentSchoolId();
  const phones = new Set<string>();
  const emails = new Set<string>();
  const admissionNumbers = new Set<string>();
  for (const row of rows) {
    if (row.phone) phones.add(row.phone);
    if (row.email) emails.add(row.email);
    if (row.admissionNumber) admissionNumbers.add(row.admissionNumber);
  }

  const [
    classes,
    batches,
    years,
    existingUsernameRows,
    existingPhones,
    existingEmails,
    existingAdmissions,
  ] = await Promise.all([
    db.class.findMany({
      where: { isActive: true },
      select: { id: true, name: true, parentClass: true, academicYear: true },
    }),
    db.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, academicYear: true },
    }),
    db.academicYear.findMany({ select: { title: true, englishStartDate: true } }),
    db.$queryRawUnsafe(
      `SELECT LOWER("username") AS u FROM "User" WHERE "schoolId" = $1`,
      schoolId,
    ),
    phones.size > 0
      ? db.user.findMany({ where: { phone: { in: [...phones] } }, select: { phone: true } })
      : Promise.resolve([]),
    emails.size > 0
      ? db.user.findMany({ where: { email: { in: [...emails] } }, select: { email: true } })
      : Promise.resolve([]),
    admissionNumbers.size > 0
      ? db.studentProfile.findMany({
          where: { admissionNumber: { in: [...admissionNumbers] } },
          select: { admissionNumber: true },
        })
      : Promise.resolve([]),
  ]);

  const { mainClassByName, sectionsByParent, batchByName, yearByName } = buildHierarchyLookupMaps(
    classes as Array<{ id: string; name: string; parentClass: string | null }>,
    batches as Array<{ id: string; name: string }>,
    years as Array<{ title: string }>,
  );

  const yearStartDateByTitle = new Map<string, Date>();
  for (const year of years as Array<{ title: string; englishStartDate: Date }>) {
    yearStartDateByTitle.set(year.title, year.englishStartDate);
  }

  return {
    mainClassByName,
    sectionsByParent,
    batchByName,
    yearByName,
    yearStartDateByTitle,
    existingUsernames: new Set(
      (existingUsernameRows as Array<{ u: string | null }>)
        .map((r) => r.u)
        .filter((u): u is string => Boolean(u)),
    ),
    existingPhones: new Set((existingPhones as Array<{ phone: string }>).map((r) => r.phone)),
    existingEmails: new Set(
      (existingEmails as Array<{ email: string | null }>)
        .map((r) => r.email)
        .filter((e): e is string => Boolean(e)),
    ),
    existingAdmissions: new Set(
      (existingAdmissions as Array<{ admissionNumber: string | null }>)
        .map((r) => r.admissionNumber)
        .filter((a): a is string => Boolean(a)),
    ),
    classes: classes as StudentBulkContext["classes"],
    batches: batches as StudentBulkContext["batches"],
    years: years as StudentBulkContext["years"],
  };
}

/** Counts of each key's occurrences within the uploaded file (case-insensitive). */
export interface WithinFileDuplicateCounts {
  phoneCounts: Map<string, number>;
  emailCounts: Map<string, number>;
  admissionCounts: Map<string, number>;
  usernameCounts: Map<string, number>;
}

export function computeWithinFileDuplicateCounts(
  rows: BaseBulkStudentRow[],
): WithinFileDuplicateCounts {
  const countOf = (selector: (r: BaseBulkStudentRow) => string | undefined) => {
    const counts = new Map<string, number>();
    for (const row of rows) {
      const raw = selector(row);
      if (!raw) continue;
      const key = raw.toLowerCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  };

  return {
    phoneCounts: countOf((r) => r.phone),
    emailCounts: countOf((r) => r.email),
    admissionCounts: countOf((r) => r.admissionNumber),
    usernameCounts: countOf((r) => r.username),
  };
}

export interface ResolvedStudentCoreFields {
  fullname: string | null;
  phone: string | null;
  email: string | null;
  academicYearTitle: string | null;
  classId: string | null;
  sectionId: string | null;
  batchId: string | null;
  dateOfBirth: Date | null;
  gender: string | null;
  caste: string | null;
  disability: string | null;
  scholarship: string | null;
  wardNumber: number | null;
}

const checkMax = (
  errors: BulkFieldError[],
  field: string,
  label: string,
  value: string | undefined,
  max: number,
) => {
  if (value && value.length > max) {
    errors.push({ field, message: `${label} cannot exceed ${max} characters` });
  }
};

/**
 * The per-row checks common to both bulk-import modes: identity fields
 * (fullname/phone/email), the AcademicYear/Class/Section/Batch name lookup
 * (tagged with a MISSING_* code instead of a plain error so callers can
 * offer to auto-create the hierarchy rather than just rejecting the row),
 * demographic enums, and free-text length limits. Mode-specific fields
 * (status, admissionDate, outstandingBalance, ...) are validated by the
 * caller on top of this.
 */
export function validateStudentCoreFields(
  ctx: StudentBulkContext,
  row: BaseBulkStudentRow,
  duplicateCounts: WithinFileDuplicateCounts,
): { errors: BulkFieldError[]; resolved: ResolvedStudentCoreFields } {
  const errors: BulkFieldError[] = [];

  const fullname = row.fullname;
  if (!fullname || fullname.length < 2) {
    errors.push({ field: "fullname", message: "Full name is required (min 2 characters)" });
  }
  checkMax(errors, "fullname", "Full name", fullname, 120);

  const phone = row.phone;
  if (!phone || phone.length < 7) {
    errors.push({ field: "phone", message: "Phone number is required (min 7 digits)" });
  } else {
    if (phone.length > 30) errors.push({ field: "phone", message: "Phone number cannot exceed 30 characters" });
    if (ctx.existingPhones.has(phone)) {
      errors.push({ field: "phone", message: "Phone number is already registered" });
    }
    if ((duplicateCounts.phoneCounts.get(phone.toLowerCase()) || 0) > 1) {
      errors.push({ field: "phone", message: "Phone number is duplicated within this upload" });
    }
  }

  const email = row.email;
  if (email) {
    if (!EMAIL_REGEX.test(email)) {
      errors.push({ field: "email", message: "Email address is invalid" });
    } else {
      if (ctx.existingEmails.has(email)) {
        errors.push({ field: "email", message: "Email address is already in use" });
      }
      if ((duplicateCounts.emailCounts.get(email.toLowerCase()) || 0) > 1) {
        errors.push({ field: "email", message: "Email address is duplicated within this upload" });
      }
    }
  }

  const academicYearTitle = row.academicYear
    ? ctx.yearByName.get(normalizeLookupKey(row.academicYear))
    : undefined;
  if (!row.academicYear) {
    errors.push({ field: "academicYear", message: "Academic year is required" });
  } else if (!academicYearTitle) {
    errors.push({
      field: "academicYear",
      message: `Academic year "${row.academicYear}" was not found`,
      code: "MISSING_ACADEMIC_YEAR",
    });
  }

  let classId: string | null = null;
  if (!row.className) {
    errors.push({ field: "className", message: "Class is required" });
  } else {
    const norm = normalizeLookupKey(row.className);
    const matches = ctx.mainClassByName.get(norm);
    if (!matches || matches.length === 0) {
      errors.push({
        field: "className",
        message: `Class "${row.className}" was not found`,
        code: "MISSING_CLASS",
      });
    } else if (matches.length > 1) {
      errors.push({ field: "className", message: `Class "${row.className}" is ambiguous (multiple matches)` });
    } else {
      classId = matches[0];
    }
  }

  let sectionId: string | null = null;
  if (row.sectionName) {
    if (!classId) {
      errors.push({
        field: "sectionName",
        message: "Resolve the class before specifying a section",
        code: "MISSING_SECTION",
      });
    } else {
      const inner = ctx.sectionsByParent.get(classId);
      const matches = inner?.get(normalizeLookupKey(row.sectionName));
      if (!matches || matches.length === 0) {
        errors.push({
          field: "sectionName",
          message: `Section "${row.sectionName}" was not found under this class`,
          code: "MISSING_SECTION",
        });
      } else if (matches.length > 1) {
        errors.push({ field: "sectionName", message: `Section "${row.sectionName}" is ambiguous` });
      } else {
        sectionId = matches[0];
      }
    }
  }

  let batchId: string | null = null;
  if (!row.batchName) {
    errors.push({ field: "batchName", message: "Batch is required" });
  } else {
    const matches = ctx.batchByName.get(normalizeLookupKey(row.batchName));
    if (!matches || matches.length === 0) {
      errors.push({
        field: "batchName",
        message: `Batch "${row.batchName}" was not found`,
        code: "MISSING_BATCH",
      });
    } else if (matches.length > 1) {
      errors.push({ field: "batchName", message: `Batch "${row.batchName}" is ambiguous (multiple matches)` });
    } else {
      batchId = matches[0];
    }
  }

  let dateOfBirth: Date | null = null;
  if (row.dateOfBirth) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(row.dateOfBirth);
    if (!match) {
      errors.push({ field: "dateOfBirth", message: "Date of birth must be in YYYY-MM-DD format" });
    } else {
      const parsed = new Date(`${row.dateOfBirth}T00:00:00.000Z`);
      if (Number.isNaN(parsed.getTime())) {
        errors.push({ field: "dateOfBirth", message: "Date of birth is not a valid date" });
      } else {
        dateOfBirth = parsed;
      }
    }
  }

  let gender: string | null = null;
  if (row.gender) {
    const normalized = row.gender.trim().toLowerCase();
    if (!BULK_GENDER_OPTIONS.includes(normalized)) {
      errors.push({ field: "gender", message: "Gender must be male, female or other" });
    } else {
      gender = normalized;
    }
  }

  const caste = resolveCasteEnum(row.casteEthnicity);
  if (!caste.ok) errors.push({ field: "casteEthnicity", message: `Caste/Ethnicity "${row.casteEthnicity}" is not recognised` });
  const disability = resolveDisabilityEnum(row.disabilityType);
  if (!disability.ok) errors.push({ field: "disabilityType", message: `Disability type "${row.disabilityType}" is not recognised` });
  const scholarship = resolveScholarshipEnum(row.scholarshipType);
  if (!scholarship.ok) errors.push({ field: "scholarshipType", message: `Scholarship type "${row.scholarshipType}" is not recognised` });

  let wardNumber: number | null = null;
  if (row.wardNumber) {
    const parsed = Number(row.wardNumber);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 999) {
      errors.push({ field: "wardNumber", message: "Ward number must be a whole number between 1 and 999" });
    } else {
      wardNumber = parsed;
    }
  }

  if (row.admissionNumber) {
    checkMax(errors, "admissionNumber", "Admission number", row.admissionNumber, 40);
    if (ctx.existingAdmissions.has(row.admissionNumber)) {
      errors.push({ field: "admissionNumber", message: "Admission number is already in use" });
    }
    if ((duplicateCounts.admissionCounts.get(row.admissionNumber.toLowerCase()) || 0) > 1) {
      errors.push({ field: "admissionNumber", message: "Admission number is duplicated within this upload" });
    }
  }

  if (row.username) {
    if (row.username.length < 3 || row.username.length > 60 || !USERNAME_REGEX.test(row.username)) {
      errors.push({ field: "username", message: "Username must be 3-60 characters (letters, numbers, . _ - only)" });
    } else {
      if (ctx.existingUsernames.has(row.username.toLowerCase())) {
        errors.push({ field: "username", message: "Username is already in use" });
      }
      if ((duplicateCounts.usernameCounts.get(row.username.toLowerCase()) || 0) > 1) {
        errors.push({ field: "username", message: "Username is duplicated within this upload" });
      }
    }
  }
  if (row.password && (row.password.length < 1 || row.password.length > 80)) {
    errors.push({ field: "password", message: "Password cannot exceed 80 characters" });
  }

  checkMax(errors, "rollNumber", "Roll number", row.rollNumber, 40);
  checkMax(errors, "bloodGroup", "Blood group", row.bloodGroup, 10);
  checkMax(errors, "nationality", "Nationality", row.nationality, 60);
  checkMax(errors, "religion", "Religion", row.religion, 60);
  checkMax(errors, "motherTongue", "Mother tongue", row.motherTongue, 80);
  checkMax(errors, "province", "Province", row.province, 80);
  checkMax(errors, "district", "District", row.district, 80);
  checkMax(errors, "municipality", "Municipality", row.municipality, 80);
  checkMax(errors, "identificationNumber", "Identification number", row.identificationNumber, 60);
  checkMax(errors, "previousSchool", "Previous school", row.previousSchool, 140);
  checkMax(errors, "address", "Address", row.address, 300);
  checkMax(errors, "emergencyContactName", "Emergency contact name", row.emergencyContactName, 120);
  checkMax(errors, "emergencyContactPhone", "Emergency contact phone", row.emergencyContactPhone, 30);
  checkMax(errors, "emergencyContactRelation", "Emergency contact relation", row.emergencyContactRelation, 80);
  checkMax(errors, "medicalNotes", "Medical notes", row.medicalNotes, 500);
  checkMax(errors, "notes", "Notes", row.notes, 1000);

  return {
    errors,
    resolved: {
      fullname: fullname ? fullname.trim() : null,
      phone: phone ? phone.trim() : null,
      email: email || null,
      academicYearTitle: academicYearTitle || null,
      classId,
      sectionId,
      batchId,
      dateOfBirth,
      gender,
      caste: caste.value,
      disability: disability.value,
      scholarship: scholarship.value,
      wardNumber,
    },
  };
}

export interface MissingHierarchyDiff {
  academicYears: Array<{ title: string }>;
  batches: Array<{ name: string; academicYearTitle: string }>;
  classes: Array<{ name: string; academicYearTitle: string; batchName: string }>;
  sections: Array<{
    name: string;
    parentClassName: string;
    academicYearTitle: string;
    batchName: string;
  }>;
}

/**
 * Walks every row once and reports the distinct AcademicYear/Batch/Class/
 * Section names referenced that don't exist yet, deduplicated across rows.
 * A missing academic year necessarily makes its batch/class/section missing
 * too (nothing to match them against) — the confirm-and-create step handles
 * that by creating in year -> batch -> class -> section order regardless.
 */
export function computeMissingHierarchyDiff(
  ctx: HierarchyLookupContext,
  rows: HierarchyLookupRow[],
): MissingHierarchyDiff {
  const missingYears = new Map<string, { title: string }>();
  const missingBatches = new Map<string, { name: string; academicYearTitle: string }>();
  const missingClasses = new Map<
    string,
    { name: string; academicYearTitle: string; batchName: string }
  >();
  const missingSections = new Map<
    string,
    { name: string; parentClassName: string; academicYearTitle: string; batchName: string }
  >();

  for (const row of rows) {
    const yearTitle = row.academicYear?.trim();
    const yearKey = yearTitle ? normalizeLookupKey(yearTitle) : "";
    const yearExists = yearTitle ? ctx.yearByName.has(yearKey) : false;
    if (yearTitle && !yearExists) {
      missingYears.set(yearKey, { title: yearTitle });
    }

    const batchName = row.batchName?.trim();
    const batchMatches = batchName ? ctx.batchByName.get(normalizeLookupKey(batchName)) : undefined;
    if (batchName && (!batchMatches || batchMatches.length === 0)) {
      missingBatches.set(`${yearKey}::${normalizeLookupKey(batchName)}`, {
        name: batchName,
        academicYearTitle: yearTitle || "",
      });
    }

    const className = row.className?.trim();
    const classMatches = className
      ? ctx.mainClassByName.get(normalizeLookupKey(className))
      : undefined;
    const classExists = Boolean(classMatches && classMatches.length === 1);
    if (className && (!classMatches || classMatches.length === 0)) {
      missingClasses.set(`${yearKey}::${normalizeLookupKey(batchName || "")}::${normalizeLookupKey(className)}`, {
        name: className,
        academicYearTitle: yearTitle || "",
        batchName: batchName || "",
      });
    }

    const sectionName = row.sectionName?.trim();
    if (sectionName) {
      const parentId = classExists ? classMatches![0] : null;
      const sectionExists =
        parentId &&
        ctx.sectionsByParent.get(parentId)?.get(normalizeLookupKey(sectionName))?.length === 1;
      if (!sectionExists) {
        missingSections.set(
          `${yearKey}::${normalizeLookupKey(batchName || "")}::${normalizeLookupKey(className || "")}::${normalizeLookupKey(sectionName)}`,
          {
            name: sectionName,
            parentClassName: className || "",
            academicYearTitle: yearTitle || "",
            batchName: batchName || "",
          },
        );
      }
    }
  }

  return {
    academicYears: [...missingYears.values()],
    batches: [...missingBatches.values()],
    classes: [...missingClasses.values()],
    sections: [...missingSections.values()],
  };
}

export const hasMissingHierarchy = (diff: MissingHierarchyDiff) =>
  diff.academicYears.length > 0 ||
  diff.batches.length > 0 ||
  diff.classes.length > 0 ||
  diff.sections.length > 0;
