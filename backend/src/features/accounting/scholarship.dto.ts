import { z } from "zod";
import { feeHeadKeySchema } from "./fee-head.dto";

// TERM / CUSTOM only remain on older awards; new periods follow billing cycles.
export const scholarshipDurationEnum = z.enum([
  "FULL_PROGRAM",
  "ACADEMIC_YEAR",
  "BILLING_CYCLES",
  "ONE_TIME",
]);

const monthKey = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");

/** What happens to periods already billed: all of them, unpaid ones only, or none. */
export const applyFromEnum = z.enum(["RETROACTIVE", "UNPAID_ONLY", "NEXT_BILL"]);
export type ApplyFrom = z.infer<typeof applyFromEnum>;

const dateString = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date");

const periodString = z
  .string()
  .regex(/^(admission|\d{4}-(0[1-9]|1[0-2]))$/, "Use 'admission' or YYYY-MM");

const schemeBase = z.object({
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  discountType: z.enum(["PERCENTAGE", "FLAT_AMOUNT"]),
  discountValue: z.number().positive(),
  /** Empty = every fee head (flat amounts only). */
  targetHeads: z.array(feeHeadKeySchema),
  defaultDuration: scholarshipDurationEnum,
  isActive: z.boolean(),
});

export type SchemeRuleInput = {
  discountType?: "PERCENTAGE" | "FLAT_AMOUNT";
  discountValue?: number;
  targetHeads?: string[];
  defaultDuration?: z.infer<typeof scholarshipDurationEnum>;
};

/** Cross-field rule violations; the service re-runs this on merged updates. */
export const schemeRuleViolations = (data: SchemeRuleInput) => {
  const issues: { path: keyof SchemeRuleInput; message: string }[] = [];
  if (data.defaultDuration === "ONE_TIME" && data.discountType === "PERCENTAGE") {
    issues.push({ path: "defaultDuration", message: "One-time scholarships must be a flat amount" });
  }
  if (
    data.discountType === "PERCENTAGE" &&
    data.discountValue !== undefined &&
    data.discountValue > 100
  ) {
    issues.push({ path: "discountValue", message: "Percentage cannot exceed 100" });
  }
  if (data.discountType === "PERCENTAGE" && data.targetHeads?.length === 0) {
    issues.push({ path: "targetHeads", message: "Select at least one fee head for a percentage discount" });
  }
  return issues;
};

const checkSchemeRules = (data: SchemeRuleInput, ctx: z.RefinementCtx) => {
  for (const issue of schemeRuleViolations(data)) {
    ctx.addIssue({ code: "custom", path: [issue.path], message: issue.message });
  }
};

export const createScholarshipSchemeSchema = schemeBase
  .extend({
    defaultDuration: scholarshipDurationEnum.optional().default("FULL_PROGRAM"),
    isActive: z.boolean().optional().default(true),
  })
  .superRefine(checkSchemeRules);

// No defaults here: a partial update must not reset fields it doesn't send.
export const updateScholarshipSchemeSchema = schemeBase
  .partial()
  .superRefine(checkSchemeRules);

const awardBase = z.object({
  schemeId: z.string().uuid(),
  durationType: scholarshipDurationEnum.optional(),
  academicYearId: z.string().min(1).optional(),
  /** BILLING_CYCLES: any month inside the first cycle (default: this cycle). */
  cycleStart: monthKey.optional(),
  cycleCount: z.number().int().min(1).max(60).optional(),
  validFrom: dateString.optional(),
  validUntil: dateString.nullable().optional(),
  oneTimePeriod: periodString.nullable().optional(),
  applyFrom: applyFromEnum.optional().default("UNPAID_ONLY"),
  remarks: z.string().optional(),
});

export const awardScholarshipSchema = awardBase;
export const previewScholarshipSchema = awardBase;

export const updateAwardDatesSchema = z.object({
  validFrom: dateString.optional(),
  validUntil: dateString.nullable().optional(),
  applyFrom: applyFromEnum.optional().default("UNPAID_ONLY"),
});

export const revokeScholarshipSchema = z.object({
  revokeReason: z.string().optional(),
  reverseBilledFrom: periodString.optional(),
});

const admissionFeeLine = z.object({
  headKey: z.string().min(1),
  label: z.string().trim().min(1).max(80),
  amount: z.number().finite().min(0),
});

export const previewAdmissionScholarshipsSchema = z.object({
  admissionDate: dateString.optional(),
  academicYear: z.string().trim().min(1).optional(),
  charges: z.array(admissionFeeLine).max(50),
  discounts: z.array(admissionFeeLine).max(50).optional().default([]),
});

export type CreateScholarshipSchemeInput = z.infer<typeof createScholarshipSchemeSchema>;
export type UpdateScholarshipSchemeInput = z.infer<typeof updateScholarshipSchemeSchema>;
export type AwardScholarshipInput = z.infer<typeof awardScholarshipSchema>;
export type UpdateAwardDatesInput = z.infer<typeof updateAwardDatesSchema>;
export type RevokeScholarshipInput = z.infer<typeof revokeScholarshipSchema>;
export type PreviewAdmissionScholarshipsInput = z.infer<typeof previewAdmissionScholarshipsSchema>;
