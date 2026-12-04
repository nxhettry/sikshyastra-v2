import { z } from "zod";
import { baseBulkStudentRowSchema } from "../../lib/student-bulk-shared";

const uuidField = z.string().trim().min(1, "Invalid identifier");
const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined));

const phoneSchema = z
  .string()
  .trim()
  .min(7, "Phone number must be at least 7 digits")
  .max(30, "Phone number cannot exceed 30 characters");

const emailSchema = z
  .string()
  .trim()
  .email("Please enter a valid email address")
  .max(120)
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const relationSchema = z.enum([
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
]);

const statusSchema = z.enum([
  "pending_admission",
  "active",
  "graduated",
  "transferred",
  "withdrawn",
  "inactive",
]);

const timelineEntryInputSchema = z.object({
  title: z.string().trim().min(1).max(140),
  description: optionalTrimmedString(800),
  entryType: z.string().trim().min(1).max(60),
  category: z.string().trim().min(1).max(60),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
  occurredAt: z.coerce.date().optional(),
  visibleToGuardian: z.boolean().optional(),
  isConfidential: z.boolean().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const documentInputSchema = z.object({
  category: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(120),
  url: z.string().trim().url().max(500),
  fileType: optionalTrimmedString(80),
  fileSize: z.number().int().min(0).optional(),
  description: optionalTrimmedString(300),
});

const guardianInputSchema = z.object({
  guardianId: uuidField,
  relationship: relationSchema,
  isPrimary: z.boolean().optional(),
  isEmergencyContact: z.boolean().optional(),
  canPickup: z.boolean().optional(),
  livesWithStudent: z.boolean().optional(),
  notes: optionalTrimmedString(300),
});

const studentCoreInputSchema = z.object({
  fullname: z.string().trim().min(2).max(120),
  phone: phoneSchema,
  email: emailSchema,
  address: optionalTrimmedString(300),
  username: optionalTrimmedString(60),
  password: optionalTrimmedString(80),
  isActive: z.boolean().optional(),
  admissionNumber: optionalTrimmedString(40),
  rollNumber: optionalTrimmedString(40),
  photoUrl: z.union([z.literal(""), z.string().trim().url().max(500)]).optional(),
  dateOfBirth: z.coerce.date().optional(),
  gender: optionalTrimmedString(30),
  bloodGroup: optionalTrimmedString(10),
  nationality: optionalTrimmedString(60),
  religion: optionalTrimmedString(60),
  casteEthnicity: z
    .enum(["DALIT", "JANAJATI", "BRAHMIN_CHHETRI", "MADHESI", "MUSLIM", "OTHER"])
    .optional(),
  motherTongue: optionalTrimmedString(80),
  disabilityType: z
    .enum(["NONE", "PHYSICAL", "VISUAL", "HEARING", "INTELLECTUAL", "MULTIPLE"])
    .optional(),
  hasEcdExperience: z.boolean().optional(),
  scholarshipType: z
    .enum(["NONE", "DALIT", "FEMALE", "MARGINALIZED", "MARTYR_CHILD", "MERIT_BASED"])
    .optional(),
  province: optionalTrimmedString(80),
  district: optionalTrimmedString(80),
  municipality: optionalTrimmedString(80),
  wardNumber: z.number().int().min(1).max(999).optional(),
  identificationNumber: optionalTrimmedString(60),
  house: optionalTrimmedString(40),
  previousSchool: optionalTrimmedString(140),
  medicalNotes: optionalTrimmedString(500),
  allergies: z.array(z.string().trim().min(1).max(80)).optional().default([]),
  medications: z.array(z.string().trim().min(1).max(80)).optional().default([]),
  emergencyContactName: optionalTrimmedString(120),
  emergencyContactPhone: optionalTrimmedString(30),
  emergencyContactRelation: optionalTrimmedString(80),
  academicYear: optionalTrimmedString(20),
  classId: uuidField.optional(),
  sectionId: uuidField.optional(),
  batchId: uuidField.optional(),
  admissionDate: z.coerce.date().optional(),
  joinedOn: z.coerce.date().optional(),
  exitDate: z.coerce.date().optional(),
  exitReason: optionalTrimmedString(300),
  status: statusSchema.optional(),
  notes: optionalTrimmedString(1000),
});

export const studentRecordFiltersSchema = z.object({
  search: z.string().trim().optional(),
  // Page size — hard-capped to keep the heavy SQL window manageable. Callers that
  // need more rows must paginate (page / offset below).
  sortBy: z.enum(["classRoll"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  // 1-based page index. Either `page` or `offset` may be supplied; if both are
  // missing, offset defaults to 0 (first page).
  page: z.coerce.number().int().min(1).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  status: statusSchema.optional(),
  classId: uuidField.optional(),
  batchId: uuidField.optional(),
  academicYear: z.string().trim().optional(),
  // AcademicYear.id (not the free-text `academicYear` label above). When this
  // is a non-current year, the list is sourced from StudentEnrollment history
  // instead of the live StudentProfile cache — see listStudentRecords.
  academicYearId: uuidField.optional(),
  // When provided, filters students enrolled in this subject. For optional subjects
  // this joins StudentOptionalSubject; for compulsory subjects it returns all class students.
  subjectId: uuidField.optional(),
  // When provided, returns only this specific student (used for focus/pre-selection).
  studentId: uuidField.optional(),
});

export const setOptionalSubjectsSchema = z.object({
  subjectIds: z.array(uuidField).min(0).max(20),
  academicYear: z.string().trim().min(1).max(20),
});

export const studentIdParamSchema = z.object({
  studentId: uuidField,
});

export const createStudentRecordSchema = z.object({
  student: studentCoreInputSchema,
  guardians: z.array(guardianInputSchema).optional().default([]),
  documents: z.array(documentInputSchema).optional().default([]),
  timelineEntries: z.array(timelineEntryInputSchema).optional().default([]),
});

export const updateStudentRecordSchema = z.object({
  student: studentCoreInputSchema.partial().optional(),
  guardians: z.array(guardianInputSchema).optional(),
  timelineEntries: z.array(timelineEntryInputSchema).optional(),
});

// Self-service updates accept only a Cloudinary delivery URL, never image data
// or other student-record fields. An empty string removes the profile photo.
export const updateMyPhotoSchema = z.object({
  photoUrl: z.union([
    z.literal(""),
    z.string().trim().url().max(500).refine((value) => {
      try {
        const url = new URL(value);
        return url.protocol === "https:" && url.hostname === "res.cloudinary.com"
          && !url.username && !url.password && !url.port
          && /^\/[^/]+\/image\/upload\/.+/.test(url.pathname);
      } catch {
        return false;
      }
    }, "Choose a photo uploaded to Cloudinary"),
  ]),
}).strict();

// --- Bulk upload --------------------------------------------------------
// Rows arrive already parsed from the client's spreadsheet. The field
// primitives and per-row shape are shared with the accounting feature's
// direct-admission bulk import — see lib/student-bulk-shared.ts.
export const bulkStudentRowSchema = baseBulkStudentRowSchema;

export const bulkStudentsSchema = z.object({
  rows: z.array(bulkStudentRowSchema).min(1, "Upload at least one row"),
});

export const addStudentDocumentSchema = documentInputSchema;
export const addStudentTimelineEntrySchema = timelineEntryInputSchema;

export const bulkResetPasswordsSchema = z.object({
  studentIds: z.array(z.string().trim().uuid("Invalid identifier")).min(1, "Select at least one student").max(500, "Maximum 500 at once"),
  // Force-reset students still inside their 15-day cooldown — set once the
  // admin has confirmed the warning listing who's affected.
  override: z.boolean().optional(),
});

export const tokenPayloadSchema = z.object({
  userId: z.string().trim().min(1),
  role: z.string().trim().min(1),
  permissions: z.array(z.string()).optional(),
});

export type CreateStudentRecordInput = z.infer<typeof createStudentRecordSchema>;
export type UpdateStudentRecordInput = z.infer<typeof updateStudentRecordSchema>;
export type StudentRecordFilters = z.infer<typeof studentRecordFiltersSchema>;
export type StudentDocumentInput = z.infer<typeof addStudentDocumentSchema>;
export type StudentGuardianInput = z.infer<typeof guardianInputSchema>;
export type StudentTimelineEntryInput = z.infer<typeof addStudentTimelineEntrySchema>;
export type SetOptionalSubjectsInput = z.infer<typeof setOptionalSubjectsSchema>;
export type BulkStudentRowInput = z.infer<typeof bulkStudentRowSchema>;
export type BulkStudentsInput = z.infer<typeof bulkStudentsSchema>;
export type BulkResetPasswordsInput = z.infer<typeof bulkResetPasswordsSchema>;
