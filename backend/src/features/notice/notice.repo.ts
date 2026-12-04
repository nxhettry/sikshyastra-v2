import { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";

const noticeModel = (prisma as unknown as { notice: any }).notice;

export type UserLite = {
  id: string;
  fullname: string;
  role: string;
  email: string | null;
};

export type NoticeRecord = {
  id: string;
  title: string;
  content: string | null;
  type: string;
  priority: string;
  targetAudience: string[];
  attachments: Prisma.JsonValue;
  links: Prisma.JsonValue;
  createdBy: string;
  expiresAt: Date | null;
  isPinned: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  creator: UserLite | null;
};

export type NoticeCreateInput = {
  title: string;
  content: string | null;
  type: string;
  priority: string;
  targetAudience: string[];
  attachments: Prisma.InputJsonValue;
  links: Prisma.InputJsonValue;
  createdBy: string;
  expiresAt: Date | null;
  isPinned: boolean;
  isActive: boolean;
};

export type NoticeUpdateInput = Partial<NoticeCreateInput>;

class NoticeRepository {
  async create(data: NoticeCreateInput) {
    return noticeModel.create({
      data,
      include: {
        creator: {
          select: {
            id: true,
            fullname: true,
            role: true,
            email: true,
          },
        },
      },
    }) as Promise<NoticeRecord>;
  }

  async findMany(where: Record<string, unknown>, skip: number, take: number) {
    return noticeModel.findMany({
      where,
      skip,
      take,
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      include: {
        creator: {
          select: {
            id: true,
            fullname: true,
            role: true,
            email: true,
          },
        },
      },
    }) as Promise<NoticeRecord[]>;
  }

  async count(where: Record<string, unknown>) {
    return noticeModel.count({
      where,
    }) as Promise<number>;
  }

  async findById(id: string) {
    return noticeModel.findUnique({
      where: { id },
      include: {
        creator: {
          select: {
            id: true,
            fullname: true,
            role: true,
            email: true,
          },
        },
      },
    }) as Promise<NoticeRecord | null>;
  }

  async updateById(id: string, data: NoticeUpdateInput) {
    return noticeModel.update({
      where: { id },
      data,
      include: {
        creator: {
          select: {
            id: true,
            fullname: true,
            role: true,
            email: true,
          },
        },
      },
    }) as Promise<NoticeRecord>;
  }

  async softDeleteById(id: string) {
    return noticeModel.update({
      where: { id },
      data: {
        isActive: false,
      },
      include: {
        creator: {
          select: {
            id: true,
            fullname: true,
            role: true,
            email: true,
          },
        },
      },
    }) as Promise<NoticeRecord>;
  }

  async permanentlyDeleteById(id: string) {
    return noticeModel.delete({
      where: { id },
    }) as Promise<NoticeRecord>;
  }
}

export const noticeRepository = new NoticeRepository();
