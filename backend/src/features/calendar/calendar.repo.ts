import prisma from "../../lib/prisma";

const calendarEventModel = (prisma as unknown as { calendarEvent: any }).calendarEvent;

export type CalendarEventRecord = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  startDate: Date;
  endDate: Date;
  classIds: string[];
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
  createdBy: { id: string; fullname: string } | null;
};

export type CalendarEventWriteInput = {
  title: string;
  description: string | null;
  type: string;
  startDate: Date;
  endDate: Date;
  classIds: string[];
};

const include = { createdBy: { select: { id: true, fullname: true } } };

class CalendarRepository {
  /** Events overlapping the inclusive [from, to] window. */
  async findOverlapping(from: Date, to: Date, where: Record<string, unknown> = {}) {
    return calendarEventModel.findMany({
      where: { ...where, startDate: { lte: to }, endDate: { gte: from } },
      include,
      orderBy: [{ startDate: "asc" }, { title: "asc" }],
    }) as Promise<CalendarEventRecord[]>;
  }

  async findById(id: string) {
    return calendarEventModel.findUnique({ where: { id }, include }) as Promise<CalendarEventRecord | null>;
  }

  async create(data: CalendarEventWriteInput & { createdById: string }) {
    return calendarEventModel.create({ data, include }) as Promise<CalendarEventRecord>;
  }

  async createMany(rows: (CalendarEventWriteInput & { createdById: string })[]) {
    return calendarEventModel.createMany({ data: rows }) as Promise<{ count: number }>;
  }

  async updateById(id: string, data: CalendarEventWriteInput) {
    return calendarEventModel.update({ where: { id }, data, include }) as Promise<CalendarEventRecord>;
  }

  async deleteById(id: string) {
    return calendarEventModel.delete({ where: { id } });
  }
}

export const calendarRepository = new CalendarRepository();
