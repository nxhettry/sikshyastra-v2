import { z } from "zod";

export const topicSchema = z.object({
  id: z.string().min(1, "Topic ID is required"),
  label: z.string().min(1, "Topic label is required"),
  subunitId: z.string().min(1).optional(),
  completionStatus: z.enum(["PENDING", "IN_PROGRESS", "COMPLETE"]).optional(),
  lastUpdatedLogId: z.string().optional(),
});

export const unitSchema = z.object({
  id: z.string().min(1, "Unit ID is required"),
  label: z.string().min(1, "Unit label is required"),
  section: z.enum(["THEORY", "PRACTICAL"]).optional(),
  subunits: z.array(z.object({ id: z.string().min(1), label: z.string().trim().min(1) })).optional(),
  topics: z.array(topicSchema).default([]),
}).superRefine((unit, ctx) => {
  const ids = new Set<string>();
  for (const sub of unit.subunits || []) {
    if(ids.has(sub.id)) ctx.addIssue({code:"custom",message:"Duplicate subunit ID"});
    ids.add(sub.id);
  }
  const topicIds = new Set<string>();
  for(const topic of unit.topics) {
    if(topicIds.has(topic.id)) ctx.addIssue({code:"custom",message:"Duplicate topic ID"});
    topicIds.add(topic.id);
    if(topic.subunitId && !ids.has(topic.subunitId)) ctx.addIssue({code:"custom",message:"Topic references a missing subunit"});
  }
});

export const createSyllabusSchema = z.object({
  subjectId: z.string().min(1, "Subject ID is required"),
  classId: z.string().min(1, "Class ID is required"),
  courseTitle: z.string().min(1, "Course title is required"),
  units: z.array(unitSchema).min(1, "At least one unit is required"),
  academicYear: z.string().optional().default(""),
  createdBy: z.string().optional(),
});

export const updateSyllabusSchema = z.object({
  subjectId: z.string().min(1, "Subject ID is required").optional(),
  classId: z.string().min(1, "Class ID is required").optional(),
  courseTitle: z.string().min(1, "Course title is required"),
  units: z.array(unitSchema).min(1, "At least one unit is required"),
  academicYear: z.string().optional().default(""),
});

export const listSyllabiQuerySchema = z.object({
  subjectId: z.string().optional(),
  classId: z.string().optional(),
  search: z.string().optional(),
});

export const tokenPayloadSchema = z.object({
  userId: z.string(),
  role: z.string(),
  permissions: z.array(z.string()).optional(),
});

export type TopicDto = z.infer<typeof topicSchema>;
export type UnitDto = z.infer<typeof unitSchema>;
export type CreateSyllabusDto = z.infer<typeof createSyllabusSchema>;
export type UpdateSyllabusDto = z.infer<typeof updateSyllabusSchema>;
export type ListSyllabiQueryDto = z.infer<typeof listSyllabiQuerySchema>;
export type TokenPayloadDto = z.infer<typeof tokenPayloadSchema>;
