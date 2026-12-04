import { z } from "zod";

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

export const guardianInputSchema = z.object({
  fullName: z.string().trim().min(2, "Guardian name is required").max(120),
  phone: phoneSchema,
  email: emailSchema,
  occupation: optionalTrimmedString(120),
  address: optionalTrimmedString(300),
  notes: optionalTrimmedString(300),
  isActive: z.boolean().optional(),
});

export const guardianUpdateSchema = guardianInputSchema.partial();

const booleanQueryParam = z.preprocess((value) => {
  if (typeof value === "string") {
    const normalized = value.toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }

  return value;
}, z.boolean());

export const guardianFiltersSchema = z.object({
  search: z.string().trim().optional(),
  isActive: booleanQueryParam.optional(),
});

export const guardianIdParamSchema = z.object({
  guardianId: uuidField,
});

export const tokenPayloadSchema = z.object({
  userId: z.string().trim().min(1),
  role: z.string().trim().min(1),
  permissions: z.array(z.string()).optional(),
});

export type GuardianCreateInput = z.infer<typeof guardianInputSchema>;
export type GuardianUpdateInput = z.infer<typeof guardianUpdateSchema>;
export type GuardianFilters = z.infer<typeof guardianFiltersSchema>;
