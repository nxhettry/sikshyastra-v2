import { z } from "zod";
import prisma from "./prisma";

/**
 * The calendar a school works in. It decides how months are cut and how dates
 * are written in the apps; dates themselves are always stored and exchanged as
 * AD days (YYYY-MM-DD, Nepal time — see nepal-time.ts).
 */
export const CALENDAR_SYSTEMS = ["AD", "BS"] as const;
export type CalendarSystem = (typeof CALENDAR_SYSTEMS)[number];
export const DEFAULT_CALENDAR_SYSTEM: CalendarSystem = "AD";

export const calendarSystemSchema = z.enum(CALENDAR_SYSTEMS);

const toCalendarSystem = (value: string | null | undefined): CalendarSystem => {
  const parsed = calendarSystemSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_CALENDAR_SYSTEM;
};

export const getSchoolCalendarSystem = async (schoolId: string): Promise<CalendarSystem> => {
  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { calendarSystem: true },
  });
  return toCalendarSystem(school?.calendarSystem);
};
