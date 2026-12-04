import { z } from "zod";

export const MAX_NOTE_ATTACHMENTS = 20;

export const noteAttachmentSchema = z.object({
  url: z.string().url("Attachment URL is invalid"),
  name: z.string().min(1).max(255),
  size: z.number().nonnegative().optional(),
  type: z.string().max(255).optional(),
});

export const createClassNoteSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional(),
  classId: z.string().min(1, "classId is required"),
  classLabel: z.string().min(1, "classLabel is required"),
  sectionId: z.string().optional(),
  sectionLabel: z.string().optional(),
  subjectId: z.string().min(1, "subjectId is required"),
  attachments: z
    .array(noteAttachmentSchema)
    .min(1, "Attach at least one file")
    .max(MAX_NOTE_ATTACHMENTS),
});

export const updateClassNoteSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  attachments: z.array(noteAttachmentSchema).min(1).max(MAX_NOTE_ATTACHMENTS).optional(),
});

export const listClassNotesQuerySchema = z.object({
  classId: z.string().optional(),
  subjectId: z.string().optional(),
  teacherId: z.string().optional(),
  search: z.string().optional(),
});

export const classNoteIdSchema = z.string().uuid("Invalid note ID format");

export type NoteAttachment = z.infer<typeof noteAttachmentSchema>;
export type CreateClassNoteDto = z.infer<typeof createClassNoteSchema>;
export type UpdateClassNoteDto = z.infer<typeof updateClassNoteSchema>;
export type ListClassNotesQueryDto = z.infer<typeof listClassNotesQuerySchema>;
