import { Prisma } from "@prisma/client";
import {
  CreateLogbookDto,
  ListLogbooksQueryDto,
  UpdateLogbookDto,
} from "./logbook.dto";
import { LogbookRecord, logbookRepository } from "./logbook.repo";
import { nepalToday } from "../../lib/nepal-time";

/** How many days back a teacher may file a logbook entry for. */
export const MAX_BACKDATE_DAYS = 30;

interface SyllabusTopic {
  id: string;
  label?: string;
  completionStatus?: "PENDING" | "IN_PROGRESS" | "COMPLETE";
  lastUpdatedLogId?: string;
}

interface SyllabusUnit {
  id: string;
  label?: string;
  topics: SyllabusTopic[];
}

export interface LogbookFilters {
  teacherId?: string;
  classId?: string;
  sectionId?: string;
  subjectId?: string;
  scheduleId?: string;
  sessionDate?: string;
  startDate?: string;
  endDate?: string;
  methodology?: string;
  status?: string;
  search?: string;
  limit?: number;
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

const parseUnits = (units: Prisma.JsonValue): SyllabusUnit[] => {
  if (!Array.isArray(units)) {
    return [];
  }

  return units as unknown as SyllabusUnit[];
};

class LogbookService {
  private assertSessionDateAllowed(sessionDate: Date) {
    const today = nepalToday();
    if (sessionDate > today) {
      throw createServiceError("Logbook entries cannot be filed for a future date", 400);
    }

    const earliest = new Date(today);
    earliest.setUTCDate(earliest.getUTCDate() - MAX_BACKDATE_DAYS);
    if (sessionDate < earliest) {
      throw createServiceError(
        `Logbook entries can only be filed up to ${MAX_BACKDATE_DAYS} days back`,
        400
      );
    }
  }

  private isLateEntry(sessionDate: Date, submittedAt: Date) {
    const endOfSessionDay = new Date(sessionDate);
    endOfSessionDay.setHours(23, 59, 59, 999);
    return submittedAt > endOfSessionDay;
  }

  private toLegacyLogbook(logbook: LogbookRecord) {
    return {
      _id: logbook.id,
      id: logbook.id,
      teacherId: logbook.teacher
        ? {
            _id: logbook.teacher.id,
            fullname: logbook.teacher.fullname,
            email: logbook.teacher.email || "",
          }
        : logbook.teacherId,
      scheduleId: logbook.scheduleId ? { _id: logbook.scheduleId } : null,
      classId: {
        _id: logbook.classId,
      },
      sectionId: logbook.sectionId
        ? {
            _id: logbook.sectionId,
          }
        : null,
      subjectId: logbook.subject
        ? {
            _id: logbook.subject.id,
            name: logbook.subject.name,
            code: logbook.subject.code,
          }
        : logbook.subjectId,
      sessionDate: logbook.sessionDate,
      startTime: logbook.startTime,
      endTime: logbook.endTime,
      duration: logbook.duration,
      unit: logbook.unit,
      unitLabel: logbook.unitLabel,
      topic: logbook.topic,
      topicLabel: logbook.topicLabel,
      methodology: logbook.methodology,
      methodologyOther: logbook.methodologyOther || "",
      media: logbook.media,
      mediaOther: logbook.mediaOther || "",
      description: logbook.description || "",
      studentsPresent: logbook.studentsPresent,
      studentsAbsent: logbook.studentsAbsent,
      roomNumber: logbook.roomNumber,
      status: logbook.status,
      isLateEntry: logbook.isLateEntry,
      submittedAt: logbook.submittedAt,
      attachments: logbook.attachments,
      homeworkAssigned: logbook.homeworkAssigned || "",
      remarks: logbook.remarks || "",
      createdAt: logbook.createdAt,
      updatedAt: logbook.updatedAt,
    };
  }

  async createLogbook(data: CreateLogbookDto & { teacherId: string }) {
    const submittedAt = new Date();
    const sessionDate = data.sessionDate ? new Date(data.sessionDate) : nepalToday();

    if (Number.isNaN(sessionDate.getTime())) {
      throw createServiceError("Invalid sessionDate format", 400);
    }

    this.assertSessionDateAllowed(sessionDate);

    const created = await logbookRepository.create({
      teacherId: data.teacherId,
      scheduleId: data.scheduleId ?? null,
      classId: data.classId,
      sectionId: data.sectionId || null,
      subjectId: data.subjectId,
      sessionDate,
      startTime: data.startTime,
      endTime: data.endTime,
      duration: data.duration,
      unit: data.unit,
      unitLabel: data.unitLabel,
      topic: data.topic,
      topicLabel: data.topicLabel,
      methodology: data.methodology,
      methodologyOther: data.methodologyOther || null,
      media: data.media,
      mediaOther: data.mediaOther || null,
      description: data.description || "",
      studentsPresent: data.studentsPresent ?? null,
      studentsAbsent: data.studentsAbsent ?? null,
      roomNumber: data.roomNumber || null,
      status: "Submitted",
      isLateEntry: this.isLateEntry(sessionDate, submittedAt),
      submittedAt,
      attachments: data.attachments || [],
      homeworkAssigned: data.homeworkAssigned || null,
      remarks: data.remarks || null,
    });

    if (data.topicCompleted !== undefined) {
      try {
        const syllabus = await logbookRepository.findActiveSyllabus(data.subjectId, data.classId);
        if (syllabus) {
          const units = parseUnits(syllabus.units);

          const nextUnits = units.map((unit) => {
            if (unit.id !== data.unit) {
              return unit;
            }

            return {
              ...unit,
              topics: (unit.topics || []).map((topic) => {
                if (topic.id !== data.topic) {
                  return topic;
                }

                return {
                  ...topic,
                  completionStatus: data.topicCompleted ? "COMPLETE" : "IN_PROGRESS",
                  lastUpdatedLogId: created.id,
                };
              }),
            };
          });

          await logbookRepository.updateSyllabusUnits(
            syllabus.id,
            nextUnits as unknown as Prisma.InputJsonValue
          );
        }
      } catch (syllabusError) {
        console.error("Error updating syllabus topic status:", syllabusError);
      }
    }

    return this.toLegacyLogbook(created);
  }

  async getLogbooks(filters: LogbookFilters) {
    const {
      teacherId,
      classId,
      sectionId,
      subjectId,
      scheduleId,
      methodology,
      status,
      search,
      sessionDate,
      startDate,
      endDate,
      limit,
    } = filters;

    const whereClauses: Record<string, unknown>[] = [];

    if (sessionDate) {
      const date = new Date(sessionDate);
      if (Number.isNaN(date.getTime())) {
        throw createServiceError("Invalid sessionDate format", 400);
      }

      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);

      whereClauses.push({
        sessionDate: {
          gte: date,
          lt: nextDay,
        },
      });
    } else if (startDate && endDate) {
      const from = new Date(startDate);
      const to = new Date(endDate);

      if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
        throw createServiceError("Invalid date range format", 400);
      }

      whereClauses.push({
        sessionDate: {
          gte: from,
          lte: to,
        },
      });
    } else if (startDate) {
      const from = new Date(startDate);
      if (Number.isNaN(from.getTime())) {
        throw createServiceError("Invalid startDate format", 400);
      }

      whereClauses.push({
        sessionDate: {
          gte: from,
        },
      });
    } else if (endDate) {
      const to = new Date(endDate);
      if (Number.isNaN(to.getTime())) {
        throw createServiceError("Invalid endDate format", 400);
      }

      whereClauses.push({
        sessionDate: {
          lte: to,
        },
      });
    }

    if (teacherId) whereClauses.push({ teacherId });
    if (classId) whereClauses.push({ classId });
    if (sectionId) whereClauses.push({ sectionId });
    if (subjectId) whereClauses.push({ subjectId });
    if (scheduleId) whereClauses.push({ scheduleId });
    if (methodology) whereClauses.push({ methodology });

    if (status) {
      if (status.includes(",")) {
        const statuses = status
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
        whereClauses.push({
          status: {
            in: statuses,
          },
        });
      } else {
        whereClauses.push({ status });
      }
    }

    if (search && search.trim() !== "") {
      whereClauses.push({
        OR: [
          {
            unitLabel: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            topicLabel: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            description: {
              contains: search,
              mode: "insensitive",
            },
          },
        ],
      });
    }

    const where = whereClauses.length > 0 ? { AND: whereClauses } : {};

    const logbooks = await logbookRepository.findMany(where, limit);

    return {
      logbooks: logbooks.map((logbook) => this.toLegacyLogbook(logbook)),
      total: logbooks.length,
      filters: {
        teacherId: teacherId || null,
        classId: classId || null,
        sectionId: sectionId || null,
        subjectId: subjectId || null,
        scheduleId: scheduleId || null,
        limit: limit ?? null,
        sessionDate: sessionDate || null,
        startDate: startDate || null,
        endDate: endDate || null,
        methodology: methodology || null,
        status: status || null,
        search: search || null,
      },
    };
  }

  async getLogbookById(id: string) {
    const logbook = await logbookRepository.findById(id);
    if (!logbook) {
      return null;
    }

    return this.toLegacyLogbook(logbook);
  }

  async updateLogbook(id: string, data: UpdateLogbookDto) {
    const existing = await logbookRepository.findById(id);
    if (!existing) {
      throw createServiceError("Logbook not found", 404);
    }

    const updated = await logbookRepository.updateById(id, {
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.duration !== undefined ? { duration: data.duration } : {}),
      ...(data.unit !== undefined ? { unit: data.unit } : {}),
      ...(data.unitLabel !== undefined ? { unitLabel: data.unitLabel } : {}),
      ...(data.topic !== undefined ? { topic: data.topic } : {}),
      ...(data.topicLabel !== undefined ? { topicLabel: data.topicLabel } : {}),
      ...(data.methodology !== undefined ? { methodology: data.methodology } : {}),
      ...(data.methodologyOther !== undefined ? { methodologyOther: data.methodologyOther || null } : {}),
      ...(data.media !== undefined ? { media: data.media } : {}),
      ...(data.mediaOther !== undefined ? { mediaOther: data.mediaOther || null } : {}),
      ...(data.description !== undefined ? { description: data.description || null } : {}),
      ...(data.studentsPresent !== undefined ? { studentsPresent: data.studentsPresent } : {}),
      ...(data.studentsAbsent !== undefined ? { studentsAbsent: data.studentsAbsent } : {}),
      ...(data.roomNumber !== undefined ? { roomNumber: data.roomNumber || null } : {}),
      ...(data.homeworkAssigned !== undefined ? { homeworkAssigned: data.homeworkAssigned || null } : {}),
      ...(data.remarks !== undefined ? { remarks: data.remarks || null } : {}),
    });

    return this.toLegacyLogbook(updated);
  }

  async deleteLogbook(id: string) {
    const existing = await logbookRepository.findById(id);
    if (!existing) {
      throw createServiceError("Logbook not found", 404);
    }

    await logbookRepository.deleteById(id);

    return {
      id,
      message: "Logbook deleted successfully",
    };
  }

  normalizeFilters(query: ListLogbooksQueryDto): LogbookFilters {
    return {
      teacherId: query.teacherId,
      classId: query.classId,
      sectionId: query.sectionId,
      subjectId: query.subjectId,
      scheduleId: query.scheduleId,
      sessionDate: query.sessionDate,
      startDate: query.startDate,
      endDate: query.endDate,
      methodology: query.methodology,
      status: query.status,
      search: query.search,
      limit: query.limit,
    };
  }
}

export { createServiceError };
export const logbookService = new LogbookService();
