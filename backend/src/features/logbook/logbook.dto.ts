import { z } from "zod";

export const sessionStatusSchema = z.enum([
  "Completed",
  "Rejected",
  "Coordinator Approved",
  "Submitted",
]);

export const logbookFormSchema = z
  .object({
    unit: z.string().min(1, "Please select a unit"),
    topic: z.string().min(1, "Please select a topic"),
    description: z.string().optional(),
    methodology: z.string().min(1, "Please select a teaching methodology"),
    methodologyOther: z.string().optional(),
    media: z.string().min(1, "Please select teaching media"),
    mediaOther: z.string().optional(),
    duration: z
      .number()
      .min(1, "Duration must be at least 1 minute")
      .max(300, "Duration cannot exceed 300 minutes"),
    topicCompleted: z.boolean().optional().default(false),
  })
  .refine(
    (data) => {
      if (data.methodology === "Other") {
        return !!data.methodologyOther && data.methodologyOther.trim().length > 0;
      }
      return true;
    },
    {
      message: "Please specify the teaching methodology",
      path: ["methodologyOther"],
    }
  )
  .refine(
    (data) => {
      if (data.media === "Other") {
        return !!data.mediaOther && data.mediaOther.trim().length > 0;
      }
      return true;
    },
    {
      message: "Please specify the teaching media",
      path: ["mediaOther"],
    }
  );

export const createLogbookSchema = logbookFormSchema.extend({
  scheduleId: z.string().optional(),
  classId: z.string().min(1, "classId is required"),
  sectionId: z.string().optional(),
  subjectId: z.string().min(1, "subjectId is required"),
  sessionDate: z.string().optional(),
  startTime: z.string().regex(/^([0-1]?\d|2[0-3]):[0-5]\d$/, "Invalid time format (HH:MM)"),
  endTime: z.string().regex(/^([0-1]?\d|2[0-3]):[0-5]\d$/, "Invalid time format (HH:MM)"),
  unitLabel: z.string().min(1, "unitLabel is required"),
  topicLabel: z.string().min(1, "topicLabel is required"),
  studentsPresent: z.number().min(0).optional(),
  studentsAbsent: z.number().min(0).optional(),
  roomNumber: z.string().max(20).optional(),
  attachments: z.array(z.string()).optional(),
  homeworkAssigned: z.string().max(500).optional(),
  remarks: z.string().max(500).optional(),
});

export const updateLogbookSchema = z.object({
  status: sessionStatusSchema.optional(),
  duration: z.number().min(1).max(300).optional(),
  unit: z.string().optional(),
  unitLabel: z.string().optional(),
  topic: z.string().optional(),
  topicLabel: z.string().optional(),
  methodology: z.string().optional(),
  methodologyOther: z.string().optional(),
  media: z.string().optional(),
  mediaOther: z.string().optional(),
  description: z.string().optional(),
  studentsPresent: z.number().min(0).optional(),
  studentsAbsent: z.number().min(0).optional(),
  roomNumber: z.string().max(20).optional(),
  homeworkAssigned: z.string().max(500).optional(),
  remarks: z.string().max(500).optional(),
});

export const listLogbooksQuerySchema = z.object({
  teacherId: z.string().optional(),
  classId: z.string().optional(),
  sectionId: z.string().optional(),
  subjectId: z.string().optional(),
  scheduleId: z.string().optional(),
  sessionDate: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  methodology: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
});

const dayKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const logbookAnalyticsQuerySchema = z
  .object({
    startDate: dayKeySchema,
    endDate: dayKeySchema,
    teacherId: z.string().optional(),
    classId: z.string().optional(),
    subjectId: z.string().optional(),
  })
  .refine((data) => data.startDate <= data.endDate, {
    message: "startDate must be on or before endDate",
    path: ["endDate"],
  });

export const tokenPayloadSchema = z.object({
  userId: z.string(),
  role: z.string(),
  permissions: z.array(z.string()).optional(),
});

export const logbookIdSchema = z.string().uuid("Invalid logbook ID format");

export type LogbookFormDto = z.infer<typeof logbookFormSchema>;
export type CreateLogbookDto = z.infer<typeof createLogbookSchema>;
export type UpdateLogbookDto = z.infer<typeof updateLogbookSchema>;
export type ListLogbooksQueryDto = z.infer<typeof listLogbooksQuerySchema>;
export type LogbookAnalyticsQueryDto = z.infer<typeof logbookAnalyticsQuerySchema>;
