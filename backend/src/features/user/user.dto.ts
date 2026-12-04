import { z } from "zod";

const roleSchema = z.enum([
  "principal",
  "admin",
  "teacher",
  "student",
  "parent",
  "accountant",
  "librarian",
  "coordinator",
  "viceprincipal",
  "director",
  "manager",
]);

const baseUserSchema = z.object({
  fullname: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(120, "Full name cannot exceed 120 characters"),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .optional()
    .or(z.literal("")),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(60, "Username cannot exceed 60 characters")
    .regex(/^[a-z0-9._-]+$/i, "Username contains unsupported characters")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .trim()
    .min(7, "Phone number must be at least 7 digits")
    .max(30, "Phone number cannot exceed 30 characters")
    .regex(
      /^[0-9\+\-\s\(\)]+$/,
      "Phone number should only contain numbers and basic formatting characters",
    ),
  address: z
    .string()
    .trim()
    .max(300, "Address cannot exceed 300 characters")
    .optional()
    .or(z.literal("")),
  // Required only when createCredentials is not explicitly false — see the
  // .superRefine below. Staff created without credentials get them later via
  // POST /api/user/:id/credentials.
  password: z
    .string()
    .trim()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).*$/,
      "Password must contain at least one uppercase letter, one lowercase letter, and one number",
    )
    .optional()
    .or(z.literal("")),
  biometricId: z
    .string()
    .trim()
    .max(120, "Biometric ID cannot exceed 120 characters")
    .optional()
    .or(z.literal("")),
  role: roleSchema,
  departmentId: z.string().trim().optional().or(z.literal("")),
  isActive: z.boolean().optional(),
  // Defaults to true so existing callers (which never send this field) keep
  // creating an account with credentials, unchanged.
  createCredentials: z.boolean().optional(),
});

export const createUserSchema = baseUserSchema.superRefine((data, ctx) => {
  const createCredentials = data.createCredentials !== false;
  if (createCredentials && !data.password) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["password"],
      message: "Password is required unless credentials are skipped",
    });
  }
});

export const updateUserSchema = baseUserSchema.omit({ createCredentials: true }).partial();

// Same complexity rule as baseUserSchema's password field — kept identical so
// a self-service change is held to the same bar as an admin-issued one.
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .trim()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).*$/,
      "Password must contain at least one uppercase letter, one lowercase letter, and one number",
    ),
});

// Self-service reset for a logged-in user who doesn't know/want to enter
// their current password — identity is already proven by the session.
export const forgetPasswordSchema = z.object({
  newPassword: z
    .string()
    .trim()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).*$/,
      "Password must contain at least one uppercase letter, one lowercase letter, and one number",
    ),
});

export const listUsersQuerySchema = z.object({
  type: z.string().optional().default("all"),
  search: z.string().optional().default(""),
  status: z.string().optional().default("all"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(200).optional().default(30),
});

export const tokenPayloadSchema = z.object({
  userId: z.string(),
  schoolId: z.string(),
  schoolSlug: z.string().optional(),
  schoolName: z.string().optional(),
  username: z.string(),
  fullname: z.string(),
  email: z.string().optional().default(""),
  phone: z.string().optional(),
  address: z.string().optional(),
  biometricId: z.string().optional(),
  role: z.string(),
  appAccess: z.array(z.string()).optional(),
  permissions: z.array(z.string()).optional(),
  features: z.array(z.string()).optional(),
  classId: z.string().optional(),
  sectionId: z.string().optional(),
});

// --- Teacher / Staff bulk upload -----------------------------------------
// Rows arrive already parsed from the client's spreadsheet. Every cell is
// kept as a loose string so we can surface per-row validation errors.
const bulkTeacherCell = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return undefined;
    if (typeof value === "number") return String(value);
    if (typeof value === "boolean") return String(value);
    const trimmed = String(value).trim();
    return trimmed.length > 0 ? trimmed : undefined;
  },
  z.string().max(1000).optional(),
);

export const bulkTeacherRowSchema = z.object({
  rowNumber: z.coerce.number().int().min(1),
  fullname: bulkTeacherCell,
  phone: bulkTeacherCell,
  email: bulkTeacherCell,
  address: bulkTeacherCell,
  role: bulkTeacherCell,
  departmentName: bulkTeacherCell,
  username: bulkTeacherCell,
  password: bulkTeacherCell,
  biometricId: bulkTeacherCell,
  isActive: bulkTeacherCell,
});

export const bulkTeachersSchema = z.object({
  rows: z.array(bulkTeacherRowSchema).min(1, "Upload at least one row"),
});

export type BulkTeacherRowInput = z.infer<typeof bulkTeacherRowSchema>;
export type BulkTeachersInput = z.infer<typeof bulkTeachersSchema>;

export type CreateUserDto = z.infer<typeof createUserSchema>;
export type UpdateUserDto = z.infer<typeof updateUserSchema>;
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;
export type ForgetPasswordDto = z.infer<typeof forgetPasswordSchema>;
export type ListUsersQueryDto = z.infer<typeof listUsersQuerySchema>;
export type TokenPayloadDto = z.infer<typeof tokenPayloadSchema>;
