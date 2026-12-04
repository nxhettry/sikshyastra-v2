import { z } from "zod";

export const noticeTypeSchema = z.enum([
  "announcement",
  "marksheet",
  "grades",
  "event",
  "holiday",
  "urgent",
  "other",
]);

export const noticeAudienceSchema = z.enum([
  "all",
  "teachers",
  "students",
  "parents",
  "staff",
]);

export const priorityLevelSchema = z.enum(["low", "normal", "high", "critical"]);

export const attachmentSchema = z.object({
  name: z.string().min(1, "Attachment name is required"),
  url: z.string().url("Invalid attachment URL"),
  fileType: z.enum(["image", "pdf", "excel", "doc", "other"]),
  size: z.number().optional(),
});

export const linkSchema = z.object({
  label: z.string().min(1, "Link label is required").max(100, "Label too long"),
  url: z.string().url("Invalid URL format"),
});

export const createNoticeSchema = z.object({
  title: z.string().min(1, "Title is required").max(150, "Title cannot exceed 150 characters").trim(),
  content: z.string().max(5000, "Content cannot exceed 5000 characters").optional(),
  type: noticeTypeSchema,
  priority: priorityLevelSchema.optional().default("normal"),
  targetAudience: z
    .array(noticeAudienceSchema)
    .min(1, "Select at least one audience")
    .refine((audiences) => {
      if (audiences.includes("all") && audiences.length > 1) {
        return false;
      }
      return true;
    }, "When 'all' is selected, no other audience can be selected"),
  attachments: z
    .array(attachmentSchema)
    .optional()
    .default([])
    .refine((attachments) => {
      const totalSize = attachments.reduce((sum, attachment) => sum + (attachment.size || 0), 0);
      return totalSize <= 20 * 1024 * 1024;
    }, "Total attachments size cannot exceed 20MB"),
  links: z
    .array(linkSchema)
    .optional()
    .default([])
    .refine((links) => links.length <= 10, "Maximum 10 links allowed"),
  expiresAt: z.string().optional(),
  isPinned: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const updateNoticeSchema = createNoticeSchema.partial();

export const listNoticesQuerySchema = z.object({
  type: noticeTypeSchema.optional(),
  targetAudience: noticeAudienceSchema.optional(),
  createdBy: z.string().optional(),
  isPinned: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return undefined;
    }),
  isActive: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return undefined;
    }),
  includeExpired: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return undefined;
    }),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const tokenPayloadSchema = z.object({
  userId: z.string(),
  role: z.string(),
  permissions: z.array(z.string()).optional(),
});

export const noticeIdSchema = z.string().uuid("Invalid notice ID format");

export type CreateNoticeDto = z.infer<typeof createNoticeSchema>;
export type UpdateNoticeDto = z.infer<typeof updateNoticeSchema>;
export type ListNoticesQueryDto = z.infer<typeof listNoticesQuerySchema>;
export type AttachmentDto = z.infer<typeof attachmentSchema>;
export type LinkDto = z.infer<typeof linkSchema>;
