import { z } from "zod";

/** Upload limits shared by the upload widget and the API (design §14). */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const FILE_TYPES = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
} as const;

export type FileMime = keyof typeof FILE_TYPES;

export const FILE_MIMES = Object.keys(FILE_TYPES) as [FileMime, ...FileMime[]];

export const FILE_PURPOSES = ["photo", "signature", "evidence", "attachment", "logo", "generated"] as const;
export type FilePurpose = (typeof FILE_PURPOSES)[number];

export const isFileMime = (value: string): value is FileMime => Object.hasOwn(FILE_TYPES, value);

export const uploadRequestSchema = z.object({
  mime: z.enum(FILE_MIMES),
  sizeBytes: z.number().int().positive().max(MAX_FILE_BYTES),
  originalName: z.string().trim().min(1).max(255),
  ownerEntity: z.string().regex(/^[a-z][a-z0-9_]{1,47}$/),
  ownerId: z.uuid(),
  purpose: z.enum(FILE_PURPOSES).optional(),
});

export type UploadRequest = z.infer<typeof uploadRequestSchema>;
