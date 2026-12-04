import { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";

const classNoteModel = (prisma as unknown as { classNote: any }).classNote;

export type ClassNoteRecord = {
  id: string;
  teacherId: string;
  classId: string;
  classLabel: string;
  sectionId: string | null;
  sectionLabel: string | null;
  subjectId: string;
  title: string;
  description: string | null;
  attachments: Prisma.JsonValue;
  createdAt: Date;
  updatedAt: Date;
  teacher: { id: string; fullname: string } | null;
  subject: { id: string; name: string; code: string } | null;
};

export type ClassNoteCreateInput = {
  teacherId: string;
  classId: string;
  classLabel: string;
  sectionId: string | null;
  sectionLabel: string | null;
  subjectId: string;
  title: string;
  description: string | null;
  attachments: Prisma.InputJsonValue;
};

export type ClassNoteUpdateInput = Partial<
  Pick<ClassNoteCreateInput, "title" | "description" | "attachments">
>;

const include = {
  teacher: { select: { id: true, fullname: true } },
  subject: { select: { id: true, name: true, code: true } },
};

class ClassNoteRepository {
  async create(data: ClassNoteCreateInput) {
    return classNoteModel.create({ data, include }) as Promise<ClassNoteRecord>;
  }

  async findMany(where: Record<string, unknown>) {
    return classNoteModel.findMany({
      where,
      include,
      orderBy: { createdAt: "desc" },
    }) as Promise<ClassNoteRecord[]>;
  }

  async findById(id: string) {
    return classNoteModel.findUnique({ where: { id }, include }) as Promise<ClassNoteRecord | null>;
  }

  async updateById(id: string, data: ClassNoteUpdateInput) {
    return classNoteModel.update({ where: { id }, data, include }) as Promise<ClassNoteRecord>;
  }

  async deleteById(id: string) {
    return classNoteModel.delete({ where: { id } });
  }
}

export const classNoteRepository = new ClassNoteRepository();
