import { z } from "zod";
import { baseBulkStudentRowSchema, bulkCell } from "../../lib/student-bulk-shared";
import { calendarSystemSchema } from "../../lib/calendar-system";
import { feeHeadKeySchema } from "./fee-head.dto";


export const billingFrequencyValues = [
  "MONTHLY",
  "ANNUAL",
  "SEMI_ANNUAL",
  "QUARTERLY",
  "ONE_TIME",
] as const;

export const receiptPaymentMethods = [
  "cash",
  "bank_transfer",
  "card",
  "upi",
  "online",
  "other",
] as const;

const uuidField = z.string().trim().min(1, "Invalid identifier");

export const tokenPayloadSchema = z.object({
  userId: z.string().trim().min(1),
  role: z.string().trim().min(1),
  permissions: z.array(z.string()).optional(),
});

export const feeRuleHeadInputSchema = z.object({
  headKey: feeHeadKeySchema,
  label: z.string().trim().min(1).max(80),
  defaultAmount: z.number().finite().min(0),
  billingFrequency: z.enum(billingFrequencyValues).optional().default("MONTHLY"),
  // 1–12 calendar month when the first charge of the cycle fires.
  // Relevant for ANNUAL (charge once), SEMI_ANNUAL (charge on this month + 6),
  // and QUARTERLY (charge every 3 months from this month). Ignored for MONTHLY
  // and ONE_TIME.
  chargeMonth: z.number().int().min(1).max(12).optional(),
  isOptional: z.boolean().optional(),
});

export const feeRuleInputSchema = z.object({
  classId: uuidField,
  sectionId: uuidField.optional(),
  batchId: uuidField.optional(),
  academicYear: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{4}$/, "Academic year format should be YYYY-YYYY")
    .optional(),
  admissionFee: z.number().finite().min(0),
  heads: z.array(feeRuleHeadInputSchema).optional().default([]),
  isActive: z.boolean().optional(),
});

export const feeRuleUpdateSchema = feeRuleInputSchema.partial();

export const feeRuleFiltersSchema = z.object({
  classId: uuidField.optional(),
  sectionId: uuidField.optional(),
  batchId: uuidField.optional(),
  academicYear: z.string().trim().optional(),
  resolve: z
    .union([z.string(), z.boolean()])
    .optional()
    .transform((value) => {
      if (typeof value === "boolean") return value;
      if (typeof value === "string") return value.toLowerCase() === "true";
      return false;
    }),
});

export const admissionLineInputSchema = z.object({
  headKey: feeHeadKeySchema,
  label: z.string().trim().min(1).max(80),
  amount: z.number().finite().min(0),
});

export const admissionDocumentInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  url: z.string().trim().url(),
  type: z.string().trim().max(80).optional(),
});

export const createAdmissionSchema = z
  .object({
    studentMode: z.enum(["existing", "new"]),
    existingStudentId: uuidField.optional(),
    newStudent: z
      .object({
        fullname: z.string().trim().min(1).max(120),
        phone: z.string().trim().min(7).max(30),
        email: z.string().trim().email().max(120).optional(),
        address: z.string().trim().max(300).optional(),
        password: z.string().trim().min(4).max(60).optional(),
      })
      .optional(),
    classId: uuidField,
    sectionId: uuidField.optional(),
    batchId: uuidField,
    academicYear: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{4}$/, "Academic year format should be YYYY-YYYY"),
    admissionDate: z.coerce.date().optional(),
    admissionFee: z.number().finite().min(0).optional(),
    discounts: z.array(admissionLineInputSchema).optional().default([]),
    additionalCharges: z.array(admissionLineInputSchema).optional().default([]),
    initialPaymentAmount: z.number().finite().min(0).optional(),
    initialPaymentMethod: z.enum(receiptPaymentMethods).optional(),
    notes: z.string().trim().max(600).optional(),
    documents: z.array(admissionDocumentInputSchema).optional().default([]),
  })
  .superRefine((value, ctx) => {
    if (value.studentMode === "existing" && !value.existingStudentId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["existingStudentId"],
        message: "existingStudentId is required when studentMode is existing",
      });
    }

    if (value.studentMode === "new" && !value.newStudent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["newStudent"],
        message: "newStudent is required when studentMode is new",
      });
    }
  });

export const createCollectionSchema = z.object({
  studentUserId: uuidField,
  charges: z.array(admissionLineInputSchema).optional().default([]),
  discountAmount: z.number().finite().min(0).optional().default(0),
  amountPaid: z.number().finite().min(0),
  paymentMethod: z.enum(receiptPaymentMethods).optional(),
  notes: z.string().trim().max(500).optional(),
  billingMonth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/, "billingMonth must be YYYY-MM")
    .optional(),
  // Which period bucket this payment should settle:
  //   "auto"        → oldest unpaid first (admission, then earliest months)
  //   "admission"   → the one-time enrollment bucket
  //   "YYYY-MM"     → a specific month
  // When omitted, billingMonth (if given) is used as the target, else "auto".
  allocationTarget: z
    .string()
    .trim()
    .regex(/^(auto|admission|\d{4}-\d{2})$/, "invalid allocationTarget")
    .optional(),
});

export const voidCollectionSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

// One-time scholarship on a bulk charge line, for the students it is given to.
export const bulkLineDiscountSchema = z
  .object({
    type: z.enum(["PERCENTAGE", "FLAT_AMOUNT"]),
    value: z.number().finite().positive(),
  })
  .refine((d) => d.type !== "PERCENTAGE" || d.value <= 100, {
    path: ["value"],
    message: "Percentage cannot exceed 100",
  });

export const bulkChargeLineInputSchema = z.object({
  headKey: feeHeadKeySchema,
  label: z.string().trim().min(1).max(80),
  amount: z.number().finite().positive(),
  discount: bulkLineDiscountSchema.optional(),
});

export const bulkChargeScopeSchema = z.object({
  classId: uuidField.optional(),
  sectionId: uuidField.optional(),
  batchId: uuidField.optional(),
  academicYear: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{4}$/, "Academic year format should be YYYY-YYYY")
    .optional(),
  studentIds: z.array(uuidField).optional(),
});

export const previewBulkChargeSchema = bulkChargeScopeSchema.superRefine((value, ctx) => {
  const hasScope =
    value.classId ||
    value.sectionId ||
    value.batchId ||
    value.academicYear ||
    (value.studentIds && value.studentIds.length > 0);
  if (!hasScope) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["scope"],
      message: "Provide at least one scope filter (class, batch, academic year, or studentIds)",
    });
  }
});

export const createBulkChargeSchema = z
  .object({
    scope: bulkChargeScopeSchema,
    charges: z.array(bulkChargeLineInputSchema).min(1, "Add at least one charge line"),
    chargeDate: z.coerce.date().optional(),
    notes: z.string().trim().max(500).optional(),
    scholarship: z
      .object({
        studentIds: z.array(uuidField).min(1, "Select at least one student").max(5000),
        reason: z.string().trim().max(200).optional(),
      })
      .optional(),
  })
  .superRefine((value, ctx) => {
    const hasDiscount = value.charges.some((line) => line.discount);
    if (hasDiscount !== Boolean(value.scholarship)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scholarship"],
        message: hasDiscount
          ? "Select the students who receive the scholarship"
          : "Enter a scholarship discount on at least one charge line",
      });
    }
    const scope = value.scope;
    const hasScope =
      scope.classId ||
      scope.sectionId ||
      scope.batchId ||
      scope.academicYear ||
      (scope.studentIds && scope.studentIds.length > 0);
    if (!hasScope) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scope"],
        message: "Provide at least one scope filter (class, batch, academic year, or studentIds)",
      });
    }
  });

export const studentListFiltersSchema = z.object({
  search: z.string().trim().optional(),
  classId: uuidField.optional(),
  sectionId: uuidField.optional(),
  batchId: uuidField.optional(),
  // Pagination over the `accounts` array. summary/byClass are still computed over
  // the full filtered set so dashboards stay accurate even when paginating.
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  page: z.coerce.number().int().min(1).optional(),
  // When true, restricts both the `accounts` page and the summary/byClass aggregates
  // to admissions with a positive outstanding balance.
  dueOnly: z.coerce.boolean().optional(),
});

export const feeCollectionSummarySchema = z.object({
  // Omit to summarize all-time (matches listStudents' lifetime totals);
  // pass to scope charges/discounts/payments to entries actually posted
  // in that fiscal year, per AccountingLedgerEntry.fiscalYearId.
  fiscalYearId: uuidField.optional(),
});

export const studentAccountParamsSchema = z.object({
  studentId: uuidField,
});

export const studentAccountQuerySchema = z.object({
  admissionId: uuidField.optional(),
});

export const proformaInvoiceParamsSchema = z.object({
  studentId: uuidField,
});

export const proformaInvoiceQuerySchema = z.object({
  billingMonth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/, "billingMonth must be YYYY-MM"),
});

export const classProformaQuerySchema = z.object({
  classId: uuidField,
  sectionId: uuidField.optional(),
  billingMonth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/, "billingMonth must be YYYY-MM"),
});

export const gradingScaleBandSchema = z.object({
  min: z.number().finite().min(0).max(100),
  grade: z.string().trim().min(1).max(8),
  gpa: z.number().finite().min(0).max(10),
});

export const gradingScaleSchema = z
  .array(gradingScaleBandSchema)
  .min(1, "At least one grading band is required")
  .max(20);

export const schoolProfileSchema = z.object({
  schoolName: z.string().trim().min(1).max(150),
  schoolNamePrefix: z.string().trim().max(100).optional(),
  address: z.string().trim().max(300).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.union([z.string().trim().email().max(120), z.literal("")]).optional(),
  pan: z.string().trim().max(50).optional(),
  registrationNo: z.string().trim().max(50).optional(),
  logoUrl: z.union([z.string().trim().url().max(500), z.literal("")]).optional(),
  receiptPrefix: z.string().trim().min(1).max(20),
  receiptFooter: z.string().trim().max(300).optional(),
  gradingScale: gradingScaleSchema.optional(),
  // --- New fields: keep address separate per user decision ---
  shortName: z.string().trim().max(30).optional().or(z.literal("")),
  establishedYear: z
    .union([z.coerce.number().int().min(1800).max(2100), z.literal(""), z.undefined()])
    .transform((v) => (v === "" || v === undefined ? undefined : Number(v)))
    .optional(),
  motto: z.string().trim().max(200).optional().or(z.literal("")),
  website: z.union([z.string().trim().url().max(500), z.literal("")]).optional(),
  secondaryPhone: z.string().trim().max(30).optional().or(z.literal("")),
  supportEmail: z.union([z.string().trim().email().max(120), z.literal("")]).optional(),
  timezone: z.string().trim().min(1).max(60).optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  dateFormat: z.string().trim().min(1).max(20).optional(),
  language: z.string().trim().min(1).max(10).optional(),
  calendarSystem: calendarSystemSchema.optional(),
  city: z.string().trim().max(100).optional().or(z.literal("")),
  state: z.string().trim().max(100).optional().or(z.literal("")),
  zipCode: z.string().trim().max(20).optional().or(z.literal("")),
  country: z.string().trim().max(100).optional().or(z.literal("")),
});

export type TokenPayload = z.infer<typeof tokenPayloadSchema>;
export type FeeRuleInput = z.infer<typeof feeRuleInputSchema>;
export type FeeRuleUpdateInput = z.infer<typeof feeRuleUpdateSchema>;
export type FeeRuleFilters = z.infer<typeof feeRuleFiltersSchema>;
export type AdmissionLineInput = z.infer<typeof admissionLineInputSchema>;
export type CreateAdmissionInput = z.infer<typeof createAdmissionSchema>;
export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type VoidCollectionInput = z.infer<typeof voidCollectionSchema>;
export type StudentListFilters = z.infer<typeof studentListFiltersSchema>;
export type FeeCollectionSummaryFilters = z.infer<typeof feeCollectionSummarySchema>;
export type SchoolProfileInput = z.infer<typeof schoolProfileSchema>;
export type GradingScaleBand = z.infer<typeof gradingScaleBandSchema>;
export type GradingScaleInput = z.infer<typeof gradingScaleSchema>;
export type BulkChargeScope = z.infer<typeof bulkChargeScopeSchema>;
export type BulkChargeLineInput = z.infer<typeof bulkChargeLineInputSchema>;
export type CreateBulkChargeInput = z.infer<typeof createBulkChargeSchema>;
export type PreviewBulkChargeInput = z.infer<typeof previewBulkChargeSchema>;
export type ProformaInvoiceParams = z.infer<typeof proformaInvoiceParamsSchema>;
export type ProformaInvoiceQuery = z.infer<typeof proformaInvoiceQuerySchema>;
export type ClassProformaQuery = z.infer<typeof classProformaQuerySchema>;

const OVERRIDABLE_BLOCKERS = ["ACADEMIC_INCOMPLETE", "LIBRARY_OUTSTANDING"] as const;
export type OverridableBlocker = (typeof OVERRIDABLE_BLOCKERS)[number];

export const promotionEntrySchema = z.object({
  studentId: uuidField,
  dueHandling: z.enum(["block", "waive", "carry_forward"]).default("block"),
  sectionId: uuidField.optional(),
  overrideBlockers: z.array(z.enum(OVERRIDABLE_BLOCKERS)).optional(),
});

export const promoteStudentsSchema = z
  .object({
    promotions: z.array(promotionEntrySchema).min(1, "At least one student required"),
    classId: uuidField.optional(),
    sectionId: uuidField.optional(),
    batchId: uuidField.optional(),
    academicYear: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{4}$/, "Academic year format should be YYYY-YYYY")
      .optional(),
    // Preferred over the `academicYear` title above: an explicit id cannot
    // be silently mis-resolved the way a title match can. The title stays
    // accepted for the existing single-student promotion UI.
    academicYearId: uuidField.optional(),
    termId: uuidField.optional(),
    // Tags every row a rollover run writes so the whole run can be found and
    // undone as one unit. Set by the rollover engine, never by an end user.
    rolloverRunId: uuidField.optional(),
    reason: z.string().trim().max(500).optional(),
    rollNumberStrategy: z.enum(["clear", "retain"]).default("clear"),
    isGraduation: z.boolean().default(false),
  })
  .refine((v) => v.isGraduation || (!!v.classId && !!v.batchId && !!v.academicYear), {
    message: "classId, batchId, and academicYear are required for non-graduation promotions",
  });

export type PromotionEntry = z.infer<typeof promotionEntrySchema>;
export type PromoteStudentsInput = z.infer<typeof promoteStudentsSchema>;

// --- Bulk direct-admission import ("Direct Admission / Existing Students") --
// Row shape and validation are shared with the student-records bulk-upload —
// see lib/student-bulk-shared.ts — plus two fields specific to migrating an
// already-enrolled student with a real current balance.
export const bulkDirectAdmissionRowSchema = baseBulkStudentRowSchema.extend({
  admissionDate: bulkCell,
  outstandingBalance: bulkCell,
});

export const bulkDirectAdmissionsValidateSchema = z.object({
  rows: z.array(bulkDirectAdmissionRowSchema).min(1, "Upload at least one row"),
});

export const bulkDirectAdmissionsCommitSchema = z.object({
  rows: z.array(bulkDirectAdmissionRowSchema).min(1, "Upload at least one row"),
  cursor: z.number().int().min(0).optional().default(0),
  pageSize: z.number().int().min(1).max(200).optional().default(100),
});

export type BulkDirectAdmissionRowInput = z.infer<typeof bulkDirectAdmissionRowSchema>;
export type BulkDirectAdmissionsCommitInput = z.infer<typeof bulkDirectAdmissionsCommitSchema>;

// --- Outstanding balances report (read-only) ---

export const balanceAdjustmentScopeSchema = z.object({
  classId: uuidField,
  sectionId: uuidField.optional(),
  batchId: uuidField.optional(),
  academicYear: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{4}$/, "Academic year format should be YYYY-YYYY")
    .optional(),
});

export type BalanceAdjustmentScope = z.infer<typeof balanceAdjustmentScopeSchema>;
