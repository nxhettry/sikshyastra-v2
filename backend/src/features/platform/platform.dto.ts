import { z } from "zod";

export const platformLoginSchema = z.object({
  email: z.string().trim().min(1, "Email is required"),
  password: z.string().min(6, "Password must be at least 6 characters long"),
});

export type PlatformLoginDto = z.infer<typeof platformLoginSchema>;

export const createSchoolSchema = z.object({
  slug: z.string().trim().min(1, "School code is required"),
  schoolName: z.string().trim().min(1, "School name is required"),
  schoolNamePrefix: z.string().trim().max(100).optional(),
  principalFullname: z.string().trim().min(1, "Principal name is required"),
  principalUsername: z.string().trim().min(1, "Principal username is required"),
  principalPassword: z.string().min(6, "Password must be at least 6 characters long"),
  principalEmail: z.string().trim().optional(),
  principalPhone: z.string().trim().min(1, "Principal phone is required"),
  // Optional plan picked at creation time; unlisted keys fall back to the
  // feature catalog's default. Validated against the real key set in the
  // service layer (schoolFeatureService.seedDefaults / setFeatures).
  features: z.record(z.string(), z.boolean()).optional(),
});

export type CreateSchoolDto = z.infer<typeof createSchoolSchema>;

export const updateSchoolSchema = z.object({
  slug: z.string().trim().min(1).optional(),
  schoolName: z.string().trim().min(1).optional(),
  schoolNamePrefix: z.string().trim().max(100).optional(),
  address: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
  pan: z.string().trim().optional(),
  registrationNo: z.string().trim().optional(),
  logoUrl: z.string().trim().optional(),
  receiptPrefix: z.string().trim().optional(),
  receiptFooter: z.string().trim().optional(),
  isActive: z.boolean().optional(),
  isMaintenance: z.boolean().optional(),
});

export type UpdateSchoolDto = z.infer<typeof updateSchoolSchema>;

export const hardDeleteSchoolSchema = z.object({
  confirmSlug: z.string().trim().min(1, "Type the school's code to confirm"),
});

export type HardDeleteSchoolDto = z.infer<typeof hardDeleteSchoolSchema>;

export const updateSchoolFeaturesSchema = z.object({
  features: z
    .array(
      z.object({
        featureKey: z.string().trim().min(1),
        enabled: z.boolean(),
      }),
    )
    .min(1, "At least one feature update is required"),
});

export type UpdateSchoolFeaturesDto = z.infer<typeof updateSchoolFeaturesSchema>;
