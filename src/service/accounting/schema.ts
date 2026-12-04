import z from "zod";
import { CALENDAR_SYSTEMS } from "@/lib/calendar";

/** A key from the school's fee head catalog. */
export const feeHeadKeySchema = z.string().regex(/^[a-z][a-z0-9_]{1,39}$/, "Invalid fee head");

export const billingFrequencyValues = [
  "MONTHLY",
  "ANNUAL",
  "SEMI_ANNUAL",
  "QUARTERLY",
  "ONE_TIME",
] as const;

const paymentMethodValues = [
  "cash",
  "bank_transfer",
  "card",
  "upi",
  "online",
  "other",
] as const;

export const feeRuleHeadSchema = z.object({
  headKey: feeHeadKeySchema,
  label: z.string().min(1).max(80),
  defaultAmount: z.number().min(0),
  billingFrequency: z.enum(billingFrequencyValues).optional().default("MONTHLY"),
  chargeMonth: z.number().int().min(1).max(12).optional(),
  isOptional: z.boolean().optional().default(false),
});

export const feeRuleSchema = z.object({
  classId: z.string().min(1, "Class is required"),
  sectionId: z.string().optional(),
  batchId: z.string().optional(),
  academicYear: z
    .string()
    .regex(/^\d{4}-\d{4}$/, "Academic year format should be YYYY-YYYY")
    .optional(),
  admissionFee: z.number().min(0, "Admission fee cannot be negative"),
  heads: z.array(feeRuleHeadSchema).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

export const admissionDocumentSchema = z.object({
  name: z.string().min(1, "Document name is required").max(120),
  url: z.string().url("Document URL must be valid"),
  type: z.string().max(80).optional(),
});

export const chargeLineSchema = z.object({
  headKey: feeHeadKeySchema,
  label: z.string().min(1).max(80),
  amount: z.number().min(0),
});

export const studentCreationSchema = z.object({
  fullname: z.string().min(2).max(100),
  phone: z.string().min(8).max(15),
  address: z.string().min(1).max(200),
  email: z.string().email().optional(),
  password: z.string().min(8).max(50).optional(),
});

export const admissionSchema = z
  .object({
    studentMode: z.enum(["existing", "new"]),
    existingStudentId: z.string().optional(),
    newStudent: studentCreationSchema.optional(),
    classId: z.string().min(1, "Class is required"),
    sectionId: z.string().optional(),
    batchId: z.string().min(1, "Batch is required"),
    academicYear: z
      .string()
      .regex(/^\d{4}-\d{4}$/, "Academic year format should be YYYY-YYYY"),
    admissionDate: z.string().optional(),
    admissionFee: z.number().min(0).optional(),
    discounts: z.array(chargeLineSchema).optional().default([]),
    additionalCharges: z.array(chargeLineSchema).optional().default([]),
    initialPaymentAmount: z.number().min(0).optional().default(0),
    initialPaymentMethod: z.enum(paymentMethodValues).optional().default("cash"),
    notes: z.string().max(600).optional(),
    documents: z.array(admissionDocumentSchema).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (data.studentMode === "existing" && !data.existingStudentId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please select an existing student",
        path: ["existingStudentId"],
      });
    }

    if (data.studentMode === "new" && !data.newStudent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "New student details are required",
        path: ["newStudent"],
      });
    }

    const discountTotal = (data.discounts || []).reduce(
      (sum, line) => sum + line.amount,
      0
    );
    const chargeTotal = (data.additionalCharges || []).reduce(
      (sum, line) => sum + line.amount,
      0
    );
    const feeValue = data.admissionFee || 0;
    const payable = feeValue + chargeTotal - discountTotal;

    if (payable < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Discounts cannot exceed total chargeable amount",
        path: ["discounts"],
      });
    }

    if ((data.initialPaymentAmount || 0) > payable) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Initial payment cannot exceed payable amount",
        path: ["initialPaymentAmount"],
      });
    }
  });

export const collectionSchema = z
  .object({
    studentUserId: z.string().min(1, "Student is required"),
    charges: z.array(chargeLineSchema).optional().default([]),
    discountAmount: z.number().min(0).optional().default(0),
    amountPaid: z.number().min(0, "Amount paid cannot be negative"),
    paymentMethod: z.enum(paymentMethodValues).optional().default("cash"),
    notes: z.string().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    const chargesTotal = (data.charges || []).reduce(
      (sum, line) => sum + line.amount,
      0
    );
    if ((data.discountAmount || 0) > chargesTotal && chargesTotal > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Discount cannot exceed added charges in this collection entry",
        path: ["discountAmount"],
      });
    }
  });

export const gradingScaleBandSchema = z.object({
  min: z.number().min(0).max(100),
  grade: z.string().min(1).max(8),
  gpa: z.number().min(0).max(10),
});

export const gradingScaleSchema = z
  .array(gradingScaleBandSchema)
  .min(1)
  .max(20);

export const schoolProfileSchema = z.object({
  schoolName: z.string().min(1).max(150),
  schoolNamePrefix: z.string().max(100).optional(),
  address: z.string().max(300).optional(),
  phone: z.string().max(30).optional(),
  email: z.union([z.string().email(), z.literal("")]).optional(),
  pan: z.string().max(50).optional(),
  registrationNo: z.string().max(50).optional(),
  logoUrl: z.union([z.string().url(), z.literal("")]).optional(),
  receiptPrefix: z.string().min(1).max(20),
  receiptFooter: z.string().max(300).optional(),
  gradingScale: gradingScaleSchema.optional(),
  shortName: z.string().max(30).optional().or(z.literal("")),
  establishedYear: z
    .union([z.coerce.number().int().min(1800).max(2100), z.literal(""), z.undefined()])
    .transform((v) => (v === "" || v === undefined ? undefined : Number(v)))
    .optional(),
  motto: z.string().max(200).optional().or(z.literal("")),
  website: z.union([z.string().url(), z.literal("")]).optional(),
  secondaryPhone: z.string().max(30).optional().or(z.literal("")),
  supportEmail: z.union([z.string().email(), z.literal("")]).optional(),
  timezone: z.string().min(1).max(60).optional(),
  currency: z.string().min(1).max(10).optional(),
  dateFormat: z.string().min(1).max(20).optional(),
  language: z.string().min(1).max(10).optional(),
  calendarSystem: z.enum(CALENDAR_SYSTEMS).optional(),
  city: z.string().max(100).optional().or(z.literal("")),
  state: z.string().max(100).optional().or(z.literal("")),
  zipCode: z.string().max(20).optional().or(z.literal("")),
  country: z.string().max(100).optional().or(z.literal("")),
});

export type FeeRuleInput = z.infer<typeof feeRuleSchema>;
export type AdmissionInput = z.infer<typeof admissionSchema>;
export type CollectionInput = z.infer<typeof collectionSchema>;
export type SchoolProfileInput = z.infer<typeof schoolProfileSchema>;
export type GradingScaleBand = z.infer<typeof gradingScaleBandSchema>;
export type GradingScale = z.infer<typeof gradingScaleSchema>;
