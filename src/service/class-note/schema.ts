import z from "zod";

export const NOTE_FILE_ACCEPT = ".ppt,.pptx,.doc,.docx,.pdf,.jpg,.jpeg,.png,.webp";

export const NoteFormSchema = z.object({
  targetKey: z.string().min(1, "Please select a class & subject"),
  title: z.string().trim().min(1, "Please enter a title").max(200),
  description: z.string().max(2000).optional(),
});

export type NoteFormSchemaType = z.infer<typeof NoteFormSchema>;
