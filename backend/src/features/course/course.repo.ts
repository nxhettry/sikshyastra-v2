import prisma from "../../lib/prisma";
import type { BillingCycle } from "../accounting/billing-cycle";

const courseModel = (prisma as unknown as { course: any }).course;
const classModel = (prisma as unknown as { class: any }).class;
const studentProfileModel = (prisma as unknown as { studentProfile: any }).studentProfile;

export type CourseLevelRecord = {
  id: string;
  name: string;
  levelNumber: number | null;
  isActive: boolean;
};

export type CourseRecord = {
  id: string;
  title: string;
  totalLevels: number;
  durationYears: number | null;
  levelUnit: "year" | "semester" | "trimester";
  promotionCadence: "annual" | "semester" | "trimester" | "manual";
  isDefault: boolean;
  isActive: boolean;
  defaultBillingCycle: BillingCycle;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  classes?: CourseLevelRecord[];
};

export type CourseCreateInput = {
  title: string;
  totalLevels: number;
  durationYears: number | null;
  levelUnit: string;
  promotionCadence: string;
  isDefault: boolean;
  defaultBillingCycle: BillingCycle;
  createdBy?: string;
};

// The one level per Class row this generates ("Year 1", "Semester 1", ...) —
// levelNumber is 1-indexed and drives ordering everywhere downstream.
export type LevelSpec = { name: string; levelNumber: number };

const levelsInclude = {
  classes: {
    where: { isActive: true },
    orderBy: { levelNumber: "asc" as const },
    select: { id: true, name: true, levelNumber: true, isActive: true },
  },
};

class CourseRepository {
  async findByTitle(title: string) {
    return courseModel.findFirst({ where: { title } }) as Promise<CourseRecord | null>;
  }

  async findDefault() {
    return courseModel.findFirst({ where: { isDefault: true } }) as Promise<CourseRecord | null>;
  }

  // Creates the Course and its auto-generated level Classes in one
  // transaction — either both land or neither does, so a course is never
  // left without the levels it claims to have.
  async createWithLevels(courseData: CourseCreateInput, levels: LevelSpec[]): Promise<CourseRecord> {
    return prisma.$transaction(async (tx) => {
      const txCourse = (tx as unknown as { course: any }).course;
      const txClass = (tx as unknown as { class: any }).class;

      const course = (await txCourse.create({ data: courseData })) as CourseRecord;

      const createdLevels: CourseLevelRecord[] = [];
      // createMany doesn't return rows, and levels need individually-generated
      // ids back for the response — created one at a time inside the same
      // transaction (level counts are small, at most a few dozen per course).
      for (const level of levels) {
        const created = await txClass.create({
          data: {
            name: level.name,
            // Legacy required columns kept only for backward compatibility
            // with pre-Course consumers that still read Class.grade —
            // structural identity now lives in (courseId, levelNumber).
            grade: level.name,
            academicYear: "",
            courseId: course.id,
            levelNumber: level.levelNumber,
            capacity: 40,
            isActive: true,
          },
          select: { id: true, name: true, levelNumber: true, isActive: true },
        });
        createdLevels.push(created);
      }

      return { ...course, classes: createdLevels };
    });
  }

  // Appends new level Classes to an existing course (duration increased).
  async appendLevels(courseId: string, levels: LevelSpec[]) {
    if (levels.length === 0) return;
    await classModel.createMany({
      data: levels.map((level) => ({
        name: level.name,
        grade: level.name,
        academicYear: "",
        courseId,
        levelNumber: level.levelNumber,
        capacity: 40,
        isActive: true,
      })),
    });
  }

  async findMaxLevelNumber(courseId: string): Promise<number> {
    const top = await classModel.findFirst({
      where: { courseId },
      orderBy: { levelNumber: "desc" },
      select: { levelNumber: true },
    });
    return top?.levelNumber ?? 0;
  }

  async findById(id: string) {
    return courseModel.findUnique({ where: { id }, include: levelsInclude }) as Promise<CourseRecord | null>;
  }

  async updateById(id: string, data: Record<string, unknown>) {
    return courseModel.update({ where: { id }, data, include: levelsInclude }) as Promise<CourseRecord>;
  }

  async deleteById(id: string) {
    return courseModel.delete({ where: { id } }) as Promise<CourseRecord>;
  }

  async findMany(where: Record<string, unknown> = {}) {
    return courseModel.findMany({
      where,
      include: levelsInclude,
      orderBy: { title: "asc" },
    }) as Promise<CourseRecord[]>;
  }

  async countClasses(courseId: string) {
    return prisma.class.count({ where: { courseId } });
  }

  async countBatches(courseId: string) {
    return prisma.batch.count({ where: { courseId } });
  }

  async renameLevel(courseId: string, classId: string, name: string) {
    const level = await classModel.findFirst({ where: { id: classId, courseId } });
    if (!level) return null;
    return classModel.update({ where: { id: classId }, data: { name, grade: name } }) as Promise<CourseLevelRecord>;
  }

  // Conservative "does this course have students in it" check for the
  // safe-edit guard — any student whose current class cache points at one
  // of this course's levels, regardless of status, blocks a shrinking edit.
  async countStudentsInCourse(courseId: string): Promise<number> {
    const classIds = (
      await classModel.findMany({ where: { courseId }, select: { id: true } })
    ).map((c: { id: string }) => c.id);
    if (classIds.length === 0) return 0;
    return studentProfileModel.count({ where: { classId: { in: classIds } } });
  }
}

export const courseRepository = new CourseRepository();
