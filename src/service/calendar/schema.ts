import z from "zod";
import { CALENDAR_EVENT_TYPES } from "./api";

export const CalendarEventFormSchema = z
  .object({
    title: z.string().trim().min(1, "Please enter a title").max(120),
    type: z.enum(CALENDAR_EVENT_TYPES),
    startDate: z.string().min(1, "Pick a start date"),
    endDate: z.string().min(1, "Pick an end date"),
    description: z.string().max(1000).optional(),
    wholeSchool: z.boolean(),
    classIds: z.array(z.string()),
  })
  .refine((value) => value.startDate <= value.endDate, {
    message: "End date cannot be before the start date",
    path: ["endDate"],
  })
  .refine((value) => value.wholeSchool || value.classIds.length > 0, {
    message: "Pick at least one class, or apply it to the whole school",
    path: ["classIds"],
  });

export type CalendarEventFormValues = z.infer<typeof CalendarEventFormSchema>;
