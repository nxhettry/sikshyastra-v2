import prisma from "../../lib/prisma";

const homeworkModel = (prisma as unknown as { homework: any }).homework;

export type HomeworkRecord = {
  id: string;
  teacherId: string;
  classId: string;
  classLabel: string;
  sectionId: string | null;
  sectionLabel: string | null;
  subjectId: string;
  title: string;
  description: string | null;
  assignedDate: Date;
  dueDate: Date | null;
  attachments: string[];
  createdAt: Date;
  updatedAt: Date;
  teacher: {
    id: string;
    fullname: string;
    email: string | null;
  } | null;
  subject: {
    id: string;
    name: string;
    code: string;
  } | null;
};

export type HomeworkCreateInput = {
  teacherId: string;
  classId: string;
  classLabel: string;
  sectionId: string | null;
  sectionLabel: string | null;
  subjectId: string;
  title: string;
  description: string | null;
  assignedDate: Date;
  dueDate: Date | null;
  attachments: string[];
};

export type HomeworkUpdateInput = Partial<HomeworkCreateInput>;

const include = {
  teacher: {
    select: {
      id: true,
      fullname: true,
      email: true,
    },
  },
  subject: {
    select: {
      id: true,
      name: true,
      code: true,
    },
  },
};

class HomeworkRepository {
  async findParentChildrenClassInfo(userId: string) {
    const guardian = await (prisma as any).guardianProfile.findUnique({
      where: { linkedUserId: userId },
      select: {
        students: {
          select: {
            student: { select: { classId: true, sectionId: true } },
          },
        },
      },
    });
    if (!guardian) return [] as Array<{ classId: string | null; sectionId: string | null }>;
    return (guardian.students as Array<{ student: { classId: string | null; sectionId: string | null } }>)
      .map((link) => link.student);
  }

  async create(data: HomeworkCreateInput) {
    return homeworkModel.create({
      data,
      include,
    }) as Promise<HomeworkRecord>;
  }

  async findMany(where: Record<string, unknown>) {
    return homeworkModel.findMany({
      where,
      include,
      orderBy: [{ assignedDate: "desc" }, { createdAt: "desc" }],
    }) as Promise<HomeworkRecord[]>;
  }

  async findById(id: string) {
    return homeworkModel.findUnique({
      where: { id },
      include,
    }) as Promise<HomeworkRecord | null>;
  }

  async updateById(id: string, data: HomeworkUpdateInput) {
    return homeworkModel.update({
      where: { id },
      data,
      include,
    }) as Promise<HomeworkRecord>;
  }

  async deleteById(id: string) {
    return homeworkModel.delete({
      where: { id },
    }) as Promise<HomeworkRecord>;
  }
}

export const homeworkRepository = new HomeworkRepository();
