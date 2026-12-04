import z from "zod";

const baseUserFormSchema = z.object({
  fullname: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name cannot exceed 100 characters")
    .regex(/^[a-zA-Z\s]+$/, "Full name should only contain letters and spaces"),
  email: z
    .string()
    .email("Please enter a valid email address")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .min(10, "Phone number must be at least 10 digits")
    .max(15, "Phone number cannot exceed 15 digits")
    .regex(
      /^[0-9\+\-\s\(\)]+$/,
      "Phone number should only contain numbers and basic formatting characters",
    ),
  address: z
    .string()
    .min(5, "Address must be at least 5 characters")
    .max(200, "Address cannot exceed 200 characters"),
  // Required only when createCredentials is true — see the .superRefine below.
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).*$/,
      "Password must contain at least one uppercase letter, one lowercase letter, and one number",
    )
    .optional()
    .or(z.literal("")),
  role: z.enum(
    [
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
    ] as const,
    { message: "Please select a valid user role" },
  ),
  departmentId: z.string().optional().or(z.literal("")),
  isActive: z.boolean(),
  createCredentials: z.boolean(),
});

export const userFormSchema = baseUserFormSchema.superRefine((data, ctx) => {
  if (data.createCredentials && !data.password) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["password"],
      message: "Password is required unless credentials are skipped",
    });
  }
});

export type UserFormSchemaType = z.infer<typeof userFormSchema>;
