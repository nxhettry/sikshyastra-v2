import {
  CreateHomeworkDto,
  ListHomeworkQueryDto,
  UpdateHomeworkDto,
} from "./homework.dto";
import { HomeworkRecord, homeworkRepository } from "./homework.repo";

export interface ClassFilter {
  classId: string;
  sectionId?: string | null;
}

export interface HomeworkFilters {
  teacherId?: string;
  classId?: string;
  sectionId?: string;
  classFilters?: ClassFilter[];
  subjectId?: string;
  assignedDate?: string;
  startDate?: string;
  endDate?: string;
  dueDate?: string;
  search?: string;
}

export type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

const createServiceError = (
  message: string,
  statusCode: number,
  details?: unknown
): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const parseDate = (value: string, fieldName: string): Date => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw createServiceError(`Invalid ${fieldName} format`, 400);
  }
  return parsed;
};

class HomeworkService {
  private getNepaliDate(): string {
    const now = new Date();
    const nepaliTime = new Date(now.getTime() + (5 * 60 + 45) * 60 * 1000);
    return nepaliTime.toISOString().split("T")[0];
  }

  private toLegacyHomework(homework: HomeworkRecord) {
    return {
      _id: homework.id,
      id: homework.id,
      teacherId: homework.teacher
        ? {
            _id: homework.teacher.id,
            fullname: homework.teacher.fullname,
            email: homework.teacher.email || "",
          }
        : homework.teacherId,
      classId: {
        _id: homework.classId,
        name: homework.classLabel,
      },
      classLabel: homework.classLabel,
      sectionId: homework.sectionId
        ? {
            _id: homework.sectionId,
            name: homework.sectionLabel || "",
          }
        : null,
      sectionLabel: homework.sectionLabel || "",
      subjectId: homework.subject
        ? {
            _id: homework.subject.id,
            name: homework.subject.name,
            code: homework.subject.code,
          }
        : homework.subjectId,
      title: homework.title,
      description: homework.description || "",
      assignedDate: homework.assignedDate,
      dueDate: homework.dueDate,
      attachments: homework.attachments,
      createdAt: homework.createdAt,
      updatedAt: homework.updatedAt,
    };
  }

  async createHomework(data: CreateHomeworkDto & { teacherId: string }) {
    const assignedDate = data.assignedDate
      ? parseDate(data.assignedDate, "assignedDate")
      : new Date(this.getNepaliDate());

    const dueDate = data.dueDate ? parseDate(data.dueDate, "dueDate") : null;

    if (dueDate && dueDate < assignedDate) {
      throw createServiceError("Due date cannot be before the assigned date", 400);
    }

    const created = await homeworkRepository.create({
      teacherId: data.teacherId,
      classId: data.classId,
      classLabel: data.classLabel,
      sectionId: data.sectionId || null,
      sectionLabel: data.sectionLabel || null,
      subjectId: data.subjectId,
      title: data.title,
      description: data.description || null,
      assignedDate,
      dueDate,
      attachments: data.attachments || [],
    });

    return this.toLegacyHomework(created);
  }

  async getHomeworks(filters: HomeworkFilters) {
    const {
      teacherId,
      classId,
      sectionId,
      classFilters,
      subjectId,
      assignedDate,
      startDate,
      endDate,
      dueDate,
      search,
    } = filters;

    const whereClauses: Record<string, unknown>[] = [];

    if (assignedDate) {
      const date = parseDate(assignedDate, "assignedDate");
      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);
      whereClauses.push({ assignedDate: { gte: date, lt: nextDay } });
    } else if (startDate && endDate) {
      whereClauses.push({
        assignedDate: {
          gte: parseDate(startDate, "startDate"),
          lte: parseDate(endDate, "endDate"),
        },
      });
    } else if (startDate) {
      whereClauses.push({ assignedDate: { gte: parseDate(startDate, "startDate") } });
    } else if (endDate) {
      whereClauses.push({ assignedDate: { lte: parseDate(endDate, "endDate") } });
    }

    if (dueDate) {
      const date = parseDate(dueDate, "dueDate");
      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);
      whereClauses.push({ dueDate: { gte: date, lt: nextDay } });
    }

    if (teacherId) whereClauses.push({ teacherId });
    if (classFilters && classFilters.length > 0) {
      whereClauses.push({
        OR: classFilters.map((cf) => ({
          classId: cf.classId,
          ...(cf.sectionId ? { sectionId: cf.sectionId } : {}),
        })),
      });
    } else {
      if (classId) whereClauses.push({ classId });
      if (sectionId) whereClauses.push({ sectionId });
    }
    if (subjectId) whereClauses.push({ subjectId });

    if (search && search.trim() !== "") {
      whereClauses.push({
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      });
    }

    const where = whereClauses.length > 0 ? { AND: whereClauses } : {};

    const homeworks = await homeworkRepository.findMany(where);

    return {
      homeworks: homeworks.map((homework) => this.toLegacyHomework(homework)),
      total: homeworks.length,
      filters: {
        teacherId: teacherId || null,
        classId: classId || null,
        sectionId: sectionId || null,
        subjectId: subjectId || null,
        assignedDate: assignedDate || null,
        startDate: startDate || null,
        endDate: endDate || null,
        dueDate: dueDate || null,
        search: search || null,
      },
    };
  }

  async getHomeworkById(id: string) {
    const homework = await homeworkRepository.findById(id);
    if (!homework) {
      return null;
    }
    return this.toLegacyHomework(homework);
  }

  async updateHomework(id: string, data: UpdateHomeworkDto) {
    const existing = await homeworkRepository.findById(id);
    if (!existing) {
      throw createServiceError("Homework not found", 404);
    }

    const assignedDate =
      data.assignedDate !== undefined
        ? parseDate(data.assignedDate, "assignedDate")
        : existing.assignedDate;

    const dueDate =
      data.dueDate !== undefined
        ? data.dueDate
          ? parseDate(data.dueDate, "dueDate")
          : null
        : existing.dueDate;

    if (dueDate && dueDate < assignedDate) {
      throw createServiceError("Due date cannot be before the assigned date", 400);
    }

    const updated = await homeworkRepository.updateById(id, {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined
        ? { description: data.description || null }
        : {}),
      ...(data.assignedDate !== undefined ? { assignedDate } : {}),
      ...(data.dueDate !== undefined ? { dueDate } : {}),
      ...(data.attachments !== undefined ? { attachments: data.attachments } : {}),
    });

    return this.toLegacyHomework(updated);
  }

  async deleteHomework(id: string) {
    const existing = await homeworkRepository.findById(id);
    if (!existing) {
      throw createServiceError("Homework not found", 404);
    }

    await homeworkRepository.deleteById(id);

    return {
      id,
      message: "Homework deleted successfully",
    };
  }

  normalizeFilters(query: ListHomeworkQueryDto): HomeworkFilters {
    return {
      teacherId: query.teacherId,
      classId: query.classId,
      sectionId: query.sectionId,
      subjectId: query.subjectId,
      assignedDate: query.assignedDate,
      startDate: query.startDate,
      endDate: query.endDate,
      dueDate: query.dueDate,
      search: query.search,
    };
  }
}

export { createServiceError };
export const homeworkService = new HomeworkService();
