import { addDayKeys, dateToDayKey, dayKeyToDate } from "../../lib/school-days";
import { resolveViewerClassScope } from "../../lib/viewer-class-scope";
import {
  BulkCreateCalendarEventsDto,
  CreateCalendarEventDto,
  ListCalendarEventsQueryDto,
  UpdateCalendarEventDto,
} from "./calendar.dto";
import { CalendarEventRecord, CalendarEventWriteInput, calendarRepository } from "./calendar.repo";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

export type Viewer = { userId: string; role: string; permissions?: string[] };

const createServiceError = (message: string, statusCode: number): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  return error;
};

const LEARNER_ROLES = new Set(["student", "parent", "guardian"]);

const toResponse = (event: CalendarEventRecord) => ({
  id: event.id,
  title: event.title,
  description: event.description ?? "",
  type: event.type,
  startDate: dateToDayKey(event.startDate),
  endDate: dateToDayKey(event.endDate),
  classIds: event.classIds,
  createdBy: event.createdBy,
  createdAt: event.createdAt,
  updatedAt: event.updatedAt,
});

const toWriteInput = (data: CreateCalendarEventDto | UpdateCalendarEventDto): CalendarEventWriteInput => ({
  title: data.title,
  description: data.description || null,
  type: data.type,
  startDate: dayKeyToDate(data.startDate),
  endDate: dayKeyToDate(data.endDate),
  classIds: Array.from(new Set(data.classIds)),
});

/**
 * Answers "is this day a holiday for these classes?" over a fixed window.
 * A school-wide holiday applies to everyone; a targeted one only to the
 * listed grades/sections.
 */
export type HolidayLookup = (day: string, ...classIds: (string | null | undefined)[]) => boolean;

export const loadHolidayLookup = async (from: string, to: string): Promise<HolidayLookup> => {
  const events = await calendarRepository.findOverlapping(dayKeyToDate(from), dayKeyToDate(to), {
    type: "holiday",
  });

  const byDay = new Map<string, { schoolWide: boolean; classIds: Set<string> }>();
  for (const event of events) {
    const first = dateToDayKey(event.startDate) > from ? dateToDayKey(event.startDate) : from;
    const last = dateToDayKey(event.endDate) < to ? dateToDayKey(event.endDate) : to;
    for (let day = first; day <= last; day = addDayKeys(day, 1)) {
      const entry = byDay.get(day) ?? { schoolWide: false, classIds: new Set<string>() };
      if (event.classIds.length === 0) entry.schoolWide = true;
      else event.classIds.forEach((id) => entry.classIds.add(id));
      byDay.set(day, entry);
    }
  }

  return (day, ...classIds) => {
    const entry = byDay.get(day);
    if (!entry) return false;
    return entry.schoolWide || classIds.some((id) => !!id && entry.classIds.has(id));
  };
};

class CalendarService {
  async list(viewer: Viewer, query: ListCalendarEventsQueryDto) {
    const where: Record<string, unknown> = query.type ? { type: query.type } : {};

    if (LEARNER_ROLES.has(viewer.role.toLowerCase())) {
      const scope = await resolveViewerClassScope(viewer, []);
      if (!scope.all) {
        const ids = Array.from(scope.classIds);
        where.OR = [{ classIds: { isEmpty: true } }, ...(ids.length ? [{ classIds: { hasSome: ids } }] : [])];
      }
    }

    const events = await calendarRepository.findOverlapping(
      dayKeyToDate(query.from),
      dayKeyToDate(query.to),
      where
    );
    return { events: events.map(toResponse), total: events.length };
  }

  async create(viewer: Viewer, data: CreateCalendarEventDto) {
    const created = await calendarRepository.create({ ...toWriteInput(data), createdById: viewer.userId });
    return toResponse(created);
  }

  async bulkCreate(viewer: Viewer, data: BulkCreateCalendarEventsDto) {
    const result = await calendarRepository.createMany(
      data.events.map((event) => ({ ...toWriteInput(event), createdById: viewer.userId }))
    );
    return { created: result.count };
  }

  async update(id: string, data: UpdateCalendarEventDto) {
    await this.assertExists(id);
    return toResponse(await calendarRepository.updateById(id, toWriteInput(data)));
  }

  async delete(id: string) {
    await this.assertExists(id);
    await calendarRepository.deleteById(id);
    return { id };
  }

  private async assertExists(id: string) {
    const event = await calendarRepository.findById(id);
    if (!event) throw createServiceError("Calendar event not found", 404);
  }
}

export const calendarService = new CalendarService();
