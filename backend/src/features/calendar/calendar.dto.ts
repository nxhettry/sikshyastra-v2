import { z } from "zod";

export const CALENDAR_EVENT_TYPES = ["holiday", "event", "exam", "other"] as const;
export type CalendarEventType = (typeof CALENDAR_EVENT_TYPES)[number];

const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");

const MAX_EVENT_DAYS = 120;
const DAY_MS = 24 * 60 * 60 * 1000;

const spanDays = (from: string, to: string) =>
  (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS + 1;

const eventFields = z.object({
  title: z.string().trim().min(1, "Title is required").max(120, "Title cannot exceed 120 characters"),
  description: z.string().trim().max(1000).optional(),
  type: z.enum(CALENDAR_EVENT_TYPES).default("holiday"),
  startDate: dayKey,
  endDate: dayKey,
  classIds: z.array(z.string().min(1)).max(200).default([]),
});

const withValidSpan = <T extends z.ZodType<{ startDate: string; endDate: string }>>(schema: T) =>
  schema
    .refine((value) => value.startDate <= value.endDate, {
      message: "End date cannot be before start date",
      path: ["endDate"],
    })
    .refine((value) => spanDays(value.startDate, value.endDate) <= MAX_EVENT_DAYS, {
      message: `An event cannot span more than ${MAX_EVENT_DAYS} days`,
      path: ["endDate"],
    });

export const createCalendarEventSchema = withValidSpan(eventFields);

export const updateCalendarEventSchema = withValidSpan(eventFields);

export const bulkCreateCalendarEventsSchema = z.object({
  events: z.array(createCalendarEventSchema).min(1, "Nothing to import").max(500),
});

export const listCalendarEventsQuerySchema = z
  .object({
    from: dayKey,
    to: dayKey,
    type: z.enum(CALENDAR_EVENT_TYPES).optional(),
  })
  .refine((value) => value.from <= value.to, { message: "`to` cannot be before `from`", path: ["to"] })
  .refine((value) => spanDays(value.from, value.to) <= 400, {
    message: "Range cannot exceed 400 days",
    path: ["to"],
  });

export const calendarEventIdSchema = z.string().uuid("Invalid event ID format");

export type CreateCalendarEventDto = z.infer<typeof createCalendarEventSchema>;
export type UpdateCalendarEventDto = z.infer<typeof updateCalendarEventSchema>;
export type BulkCreateCalendarEventsDto = z.infer<typeof bulkCreateCalendarEventsSchema>;
export type ListCalendarEventsQueryDto = z.infer<typeof listCalendarEventsQuerySchema>;
