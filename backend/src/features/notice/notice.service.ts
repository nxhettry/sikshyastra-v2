import { Prisma } from "@prisma/client";
import {
  AttachmentDto,
  CreateNoticeDto,
  LinkDto,
  ListNoticesQueryDto,
  UpdateNoticeDto,
} from "./notice.dto";
import { NoticeRecord, noticeRepository } from "./notice.repo";
import { pushService } from "../push-notification/push.service";

export interface NoticeFilters {
  type?: string;
  targetAudience?: string;
  createdBy?: string;
  isPinned?: boolean;
  isActive?: boolean;
  includeExpired?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedResult {
  notices: ReturnType<typeof toLegacyNotice>[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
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

const parseDate = (value?: string) => {
  if (!value || value.trim() === "") {
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw createServiceError("Invalid expiresAt date format", 400);
  }

  return parsed;
};

const normalizeAttachments = (attachments: Prisma.JsonValue): AttachmentDto[] => {
  if (!Array.isArray(attachments)) {
    return [];
  }

  return attachments as unknown as AttachmentDto[];
};

const normalizeLinks = (links: Prisma.JsonValue): LinkDto[] => {
  if (!Array.isArray(links)) {
    return [];
  }

  return links as unknown as LinkDto[];
};

const toLegacyNotice = (notice: NoticeRecord) => {
  return {
    _id: notice.id,
    id: notice.id,
    title: notice.title,
    content: notice.content || "",
    type: notice.type,
    priority: notice.priority,
    targetAudience: notice.targetAudience,
    attachments: normalizeAttachments(notice.attachments),
    links: normalizeLinks(notice.links),
    createdBy: notice.creator
      ? {
          _id: notice.creator.id,
          fullname: notice.creator.fullname,
          role: notice.creator.role,
          email: notice.creator.email || "",
        }
      : notice.createdBy,
    expiresAt: notice.expiresAt,
    isPinned: notice.isPinned,
    isActive: notice.isActive,
    createdAt: notice.createdAt,
    updatedAt: notice.updatedAt,
  };
};

const PUSH_BODY_MAX_LENGTH = 140;

const notifyNoticeCreated = (notice: {
  id: string;
  title: string;
  content: string | null;
  priority: string;
  targetAudience: string[];
  createdBy: string;
}) => {
  const summary = notice.content?.replace(/\s+/g, " ").trim() ?? "";
  const body =
    summary.length > PUSH_BODY_MAX_LENGTH ? `${summary.slice(0, PUSH_BODY_MAX_LENGTH - 1)}…` : summary;

  return pushService.sendToAudiences(
    notice.targetAudience,
    {
      title: notice.priority === "high" || notice.priority === "critical" ? `Important: ${notice.title}` : notice.title,
      body: body || "Tap to read the new notice",
      url: `/notification/${notice.id}`,
      tag: `notice-${notice.id}`,
    },
    notice.createdBy
  );
};

class NoticeService {
  async createNotice(data: CreateNoticeDto & { createdBy: string }) {
    if (!data.createdBy) {
      throw createServiceError("createdBy is required", 400);
    }

    if (!data.title || data.title.trim().length === 0) {
      throw createServiceError("Notice title is required", 400);
    }

    if (!data.targetAudience || data.targetAudience.length === 0) {
      throw createServiceError("At least one target audience is required", 400);
    }

    const created = await noticeRepository.create({
      title: data.title.trim(),
      content: data.content?.trim() || null,
      type: data.type,
      priority: data.priority || "normal",
      targetAudience: data.targetAudience,
      attachments: (data.attachments || []) as unknown as Prisma.InputJsonValue,
      links: (data.links || []) as unknown as Prisma.InputJsonValue,
      createdBy: data.createdBy,
      expiresAt: parseDate(data.expiresAt),
      isPinned: data.isPinned ?? false,
      isActive: data.isActive ?? true,
    });

    if (created.isActive) {
      // Delivery can take seconds for a large school; the admin's request
      // shouldn't wait on it or fail because a push service hiccuped.
      void notifyNoticeCreated(created).catch((error) =>
        console.error("[notice] push notification failed", error)
      );
    }

    return toLegacyNotice(created);
  }

  async getNotices(filters: NoticeFilters = {}): Promise<PaginatedResult> {
    const {
      type,
      targetAudience,
      createdBy,
      isPinned,
      isActive = true,
      includeExpired = false,
      search,
      page = 1,
      limit = 20,
    } = filters;

    const whereClauses: Record<string, unknown>[] = [];

    if (type) {
      whereClauses.push({ type });
    }

    if (targetAudience) {
      whereClauses.push({
        targetAudience: {
          hasSome: [targetAudience, "all"],
        },
      });
    }

    if (createdBy) {
      whereClauses.push({ createdBy });
    }

    if (isPinned !== undefined) {
      whereClauses.push({ isPinned });
    }

    if (isActive !== undefined) {
      whereClauses.push({ isActive });
    }

    if (!includeExpired) {
      whereClauses.push({
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      });
    }

    if (search && search.trim().length > 0) {
      whereClauses.push({
        OR: [
          {
            title: {
              contains: search.trim(),
              mode: "insensitive",
            },
          },
          {
            content: {
              contains: search.trim(),
              mode: "insensitive",
            },
          },
        ],
      });
    }

    const where =
      whereClauses.length === 0
        ? {}
        : {
            AND: whereClauses,
          };

    const skip = (page - 1) * limit;

    const [total, notices] = await Promise.all([
      noticeRepository.count(where),
      noticeRepository.findMany(where, skip, limit),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      notices: notices.map(toLegacyNotice),
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };
  }

  async getNoticeById(id: string) {
    const notice = await noticeRepository.findById(id);
    if (!notice) {
      return null;
    }

    return toLegacyNotice(notice);
  }

  async updateNotice(id: string, data: UpdateNoticeDto) {
    const existing = await noticeRepository.findById(id);
    if (!existing) {
      throw createServiceError("Notice not found", 404);
    }

    const updated = await noticeRepository.updateById(id, {
      ...(data.title !== undefined ? { title: data.title.trim() } : {}),
      ...(data.content !== undefined ? { content: data.content.trim() || null } : {}),
      ...(data.type !== undefined ? { type: data.type } : {}),
      ...(data.priority !== undefined ? { priority: data.priority } : {}),
      ...(data.targetAudience !== undefined ? { targetAudience: data.targetAudience } : {}),
      ...(data.attachments !== undefined
        ? { attachments: data.attachments as unknown as Prisma.InputJsonValue }
        : {}),
      ...(data.links !== undefined ? { links: data.links as unknown as Prisma.InputJsonValue } : {}),
      ...(data.expiresAt !== undefined ? { expiresAt: parseDate(data.expiresAt) } : {}),
      ...(data.isPinned !== undefined ? { isPinned: data.isPinned } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    });

    return toLegacyNotice(updated);
  }

  async deleteNotice(id: string) {
    const existing = await noticeRepository.findById(id);
    if (!existing) {
      throw createServiceError("Notice not found", 404);
    }

    const deleted = await noticeRepository.softDeleteById(id);
    return toLegacyNotice(deleted);
  }

  async permanentlyDeleteNotice(id: string) {
    const existing = await noticeRepository.findById(id);
    if (!existing) {
      throw createServiceError("Notice not found", 404);
    }

    await noticeRepository.permanentlyDeleteById(id);

    return {
      _id: existing.id,
      message: "Notice permanently deleted successfully",
    };
  }

  async togglePinNotice(id: string) {
    const existing = await noticeRepository.findById(id);
    if (!existing) {
      throw createServiceError("Notice not found", 404);
    }

    const updated = await noticeRepository.updateById(id, {
      isPinned: !existing.isPinned,
    });

    return toLegacyNotice(updated);
  }

  normalizeFilters(query: ListNoticesQueryDto): NoticeFilters {
    return {
      type: query.type,
      targetAudience: query.targetAudience,
      createdBy: query.createdBy,
      isPinned: query.isPinned,
      isActive: query.isActive,
      includeExpired: query.includeExpired,
      search: query.search,
      page: query.page,
      limit: query.limit,
    };
  }
}

export { createServiceError };
export const noticeService = new NoticeService();
