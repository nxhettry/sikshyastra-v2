import z from "zod";

const MAX_UPLOAD_SIZE = 5 * 1024 * 1024; // 5MB

const ACCEPTED_FILE_TYPE = [
  "image/png",
  "image/jpg",
  "image/jpeg",
  "image/gif",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
  "application/vnd.ms-excel", // .xls
];

export const AttachmentSchema = z.object({
  name: z.string().min(1, "Attachment name is required"),
  url: z.string().url("Invalid attachment URL"),
  fileType: z.enum(["image", "pdf", "excel", "doc", "other"]),
  size: z.number().optional(),
});

export const LinkSchema = z.object({
  label: z.string().min(1, "Link label is required").max(100, "Label too long"),
  url: z.string().url("Invalid URL format"),
});

export const CreateNoticeSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(150, "Title cannot exceed 150 characters")
    .trim(),

  content: z
    .string()
    .max(5000, "Content cannot exceed 5000 characters")
    .optional(),

  type: z.enum([
    "announcement",
    "marksheet",
    "grades",
    "event",
    "holiday",
    "urgent",
    "other",
  ]),

  priority: z.enum(["low", "normal", "high", "critical"]).default("normal"),

  targetAudience: z
    .array(z.enum(["all", "teachers", "students", "parents", "staff"]))
    .min(1, "Select at least one audience")
    .refine((audiences) => {
      if (audiences.includes("all") && audiences.length > 1) {
        return false;
      }
      return true;
    }, "When 'all' is selected, no other audience can be selected"),

  attachments: z
    .array(AttachmentSchema)
    .optional()
    .default([])
    .refine((attachments) => {
      if (!attachments) return true;
      // Check total size doesn't exceed 20MB
      const totalSize = attachments.reduce(
        (sum, att) => sum + (att.size || 0),
        0
      );
      return totalSize <= 20 * 1024 * 1024;
    }, "Total attachments size cannot exceed 20MB"),

  links: z
    .array(LinkSchema)
    .optional()
    .default([])
    .refine((links) => {
      if (!links) return true;
      return links.length <= 10;
    }, "Maximum 10 links allowed"),

  expiresAt: z.string().optional(),

  isPinned: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const UpdateNoticeSchema = CreateNoticeSchema.partial();

export type CreateNoticeSchemaType = z.infer<typeof CreateNoticeSchema>;
export type UpdateNoticeSchemaType = z.infer<typeof UpdateNoticeSchema>;
export type AttachmentSchemaType = z.infer<typeof AttachmentSchema>;
export type LinkSchemaType = z.infer<typeof LinkSchema>;
