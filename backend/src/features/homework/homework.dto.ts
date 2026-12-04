import { z } from "zod";

export const createHomeworkSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional(),
  classId: z.string().min(1, "classId is required"),
  classLabel: z.string().min(1, "classLabel is required"),
  sectionId: z.string().optional(),
  sectionLabel: z.string().optional(),
  subjectId: z.string().min(1, "subjectId is required"),
  assignedDate: z.string().optional(),
  dueDate: z.string().optional(),
  attachments: z.array(z.string()).optional(),
});

export const updateHomeworkSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  assignedDate: z.string().optional(),
  dueDate: z.string().optional(),
  attachments: z.array(z.string()).optional(),
});

export const listHomeworkQuerySchema = z.object({
  teacherId: z.string().optional(),
  classId: z.string().optional(),
  sectionId: z.string().optional(),
  subjectId: z.string().optional(),
  assignedDate: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  dueDate: z.string().optional(),
  search: z.string().optional(),
});

export const tokenPayloadSchema = z.object({
  userId: z.string(),
  role: z.string(),
  permissions: z.array(z.string()).optional(),
  classId: z.string().optional(),
  sectionId: z.string().optional(),
});

export const homeworkIdSchema = z.string().uuid("Invalid homework ID format");

export type CreateHomeworkDto = z.infer<typeof createHomeworkSchema>;
export type UpdateHomeworkDto = z.infer<typeof updateHomeworkSchema>;
export type ListHomeworkQueryDto = z.infer<typeof listHomeworkQuerySchema>;
