import prisma from "../../lib/prisma";

const classRoutineModel = (prisma as unknown as { classRoutine: any }).classRoutine;
const routineSlotModel = (prisma as unknown as { routineSlot: any }).routineSlot;
const routinePeriodModel = (prisma as unknown as { routinePeriod: any }).routinePeriod;

// Routines are keyed on (parent class, section row) while students and exams
// reference the flat class row, so callers holding a row id map it here.
export type RoutineTarget = { classId: string; sectionId: string | null };

export type RoutineSlotRecord = {
  id: string;
  routineId: string;
  orderIndex: number;
  label: string;
  startTime: string;
  endTime: string;
  isBreak: boolean;
  breakType: string | null;
};

export type RoutinePeriodRecord = {
  id: string;
  routineId: string;
  slotId: string;
  dayOfWeek: string;
  subjectId: string | null;
  teacherId: string | null;
  roomNumber: string | null;
  notes: string | null;
  subject: { id: string; name: string; code: string } | null;
  teacher: { id: string; fullname: string } | null;
};

export type ClassRoutineRecord = {
  id: string;
  classId: string;
  sectionId: string | null;
  academicYear: string;
  effectiveFrom: Date;
  effectiveUntil: Date | null;
  isActive: boolean;
  notes: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  slots: RoutineSlotRecord[];
  periods: RoutinePeriodRecord[];
};

const includeGraph = {
  slots: { orderBy: { orderIndex: "asc" as const } },
  periods: {
    include: {
      subject: { select: { id: true, name: true, code: true } },
      teacher: { select: { id: true, fullname: true } },
    },
  },
};

class RoutineRepository {
  async findByIdentity(classId: string, sectionId: string | undefined, academicYear: string) {
    return classRoutineModel.findFirst({
      where: { classId, sectionId: sectionId ?? null, academicYear },
      include: includeGraph,
    }) as Promise<ClassRoutineRecord | null>;
  }

  async findById(routineId: string) {
    return classRoutineModel.findUnique({
      where: { id: routineId },
      include: includeGraph,
    }) as Promise<ClassRoutineRecord | null>;
  }

  /**
   * Every active routine touching this class, across any academicYear —
   * mirrors the old Schedule-scanning code's own behavior of showing
   * whatever's currently active with no year filter. Includes both the
   * class-wide routine (sectionId null) and, when a sectionId is given,
   * that section's own routine — never another section's, matching the
   * old per-period "class-wide period still shows, other section's
   * doesn't" rule (see schedule.service.ts#getClassTimetable).
   */
  async findActiveRoutinesForClass(classId: string, sectionId?: string) {
    return classRoutineModel.findMany({
      where: {
        classId,
        isActive: true,
        ...(sectionId ? { OR: [{ sectionId: null }, { sectionId }] } : {}),
      },
      include: includeGraph,
    }) as Promise<ClassRoutineRecord[]>;
  }

  async resolveTargets(classRowIds: string[]): Promise<Map<string, RoutineTarget>> {
    if (classRowIds.length === 0) return new Map();
    const rows = await prisma.class.findMany({
      where: { id: { in: classRowIds } },
      select: { id: true, parentClass: true },
    });
    return new Map(
      rows.map((row) => [
        row.id,
        row.parentClass
          ? { classId: row.parentClass, sectionId: row.id }
          : { classId: row.id, sectionId: null },
      ])
    );
  }

  /** Teacher-bearing periods of every active routine for the given parent classes. */
  async findActiveTeacherPeriodsForClasses(classIds: string[]) {
    if (classIds.length === 0) return [];
    return routinePeriodModel.findMany({
      where: {
        teacherId: { not: null },
        subjectId: { not: null },
        routine: { isActive: true, classId: { in: classIds } },
      },
      select: {
        subjectId: true,
        teacherId: true,
        routine: { select: { classId: true, sectionId: true } },
      },
    }) as Promise<
      {
        subjectId: string;
        teacherId: string;
        routine: RoutineTarget;
      }[]
    >;
  }

  async create(data: {
    classId: string;
    sectionId: string | null;
    academicYear: string;
    effectiveFrom: Date;
    effectiveUntil: Date | null;
    notes: string | null;
    createdBy?: string;
    updatedBy?: string;
  }) {
    return classRoutineModel.create({
      data,
      include: includeGraph,
    }) as Promise<ClassRoutineRecord>;
  }

  async updateById(
    routineId: string,
    data: Partial<{
      effectiveFrom: Date;
      effectiveUntil: Date | null;
      notes: string | null;
      isActive: boolean;
      updatedBy?: string;
    }>
  ) {
    return classRoutineModel.update({
      where: { id: routineId },
      data,
      include: includeGraph,
    }) as Promise<ClassRoutineRecord>;
  }

  async createSlot(data: {
    routineId: string;
    orderIndex: number;
    label: string;
    startTime: string;
    endTime: string;
    isBreak: boolean;
    breakType: string | null;
  }) {
    return routineSlotModel.create({ data }) as Promise<RoutineSlotRecord>;
  }

  async updateSlot(slotId: string, data: Record<string, unknown>) {
    return routineSlotModel.update({
      where: { id: slotId },
      data,
    }) as Promise<RoutineSlotRecord>;
  }

  async findSlotById(slotId: string) {
    return routineSlotModel.findUnique({ where: { id: slotId } }) as Promise<RoutineSlotRecord | null>;
  }

  async findSlotsByRoutineId(routineId: string) {
    return routineSlotModel.findMany({
      where: { routineId },
      orderBy: { orderIndex: "asc" },
    }) as Promise<RoutineSlotRecord[]>;
  }

  async deleteSlot(slotId: string) {
    // RoutinePeriod.slotId cascades on delete — removing a slot removes its
    // cells across every day automatically, no separate cleanup needed.
    return routineSlotModel.delete({ where: { id: slotId } });
  }

  async maxOrderIndex(routineId: string): Promise<number> {
    const top = await routineSlotModel.findFirst({
      where: { routineId },
      orderBy: { orderIndex: "desc" },
      select: { orderIndex: true },
    });
    return top?.orderIndex ?? -1;
  }

  async upsertPeriod(data: {
    routineId: string;
    slotId: string;
    dayOfWeek: string;
    subjectId: string | null;
    teacherId: string | null;
    roomNumber: string | null;
    notes: string | null;
  }) {
    return routinePeriodModel.upsert({
      where: {
        routineId_slotId_dayOfWeek: {
          routineId: data.routineId,
          slotId: data.slotId,
          dayOfWeek: data.dayOfWeek,
        },
      },
      create: data,
      update: {
        subjectId: data.subjectId,
        teacherId: data.teacherId,
        roomNumber: data.roomNumber,
        notes: data.notes,
      },
    }) as Promise<RoutinePeriodRecord>;
  }

  /**
   * Every period a teacher is booked into on a given day, across EVERY
   * class routine in the school — joined to its slot for start/end time.
   * This is the single indexed query cross-class teacher-conflict detection
   * runs on (schoolId+teacherId+dayOfWeek is indexed on RoutinePeriod).
   */
  async findTeacherPeriodsOnDay(
    teacherId: string,
    dayOfWeek: string,
    excludeRoutinePeriodIds: string[] = []
  ) {
    return routinePeriodModel.findMany({
      where: {
        teacherId,
        dayOfWeek,
        ...(excludeRoutinePeriodIds.length > 0
          ? { id: { notIn: excludeRoutinePeriodIds } }
          : {}),
      },
      include: {
        slot: { select: { startTime: true, endTime: true, label: true } },
        routine: { select: { classId: true, sectionId: true } },
      },
    });
  }

  /**
   * Every period a teacher is booked into across ALL of their active class
   * routines, joined to slot (times/label) and routine (class/section/year/
   * dates). Backs the derived teacher timetable — the single source now that
   * per-teacher schedules are no longer authored by hand.
   */
  async findTeacherPeriods(teacherId: string) {
    return routinePeriodModel.findMany({
      where: {
        teacherId,
        routine: { isActive: true },
      },
      include: {
        slot: {
          select: {
            startTime: true,
            endTime: true,
            label: true,
            orderIndex: true,
            isBreak: true,
            breakType: true,
          },
        },
        subject: { select: { id: true, name: true, code: true } },
        routine: {
          select: {
            id: true,
            classId: true,
            sectionId: true,
            academicYear: true,
            effectiveFrom: true,
            effectiveUntil: true,
            isActive: true,
          },
        },
      },
    }) as Promise<TeacherRoutinePeriod[]>;
  }

  /**
   * Every staffed, non-break period of every active routine — what the
   * timetable expects to be taught each week. Backs logbook compliance.
   */
  async findTeachingPeriods(filters: { teacherId?: string; subjectId?: string }) {
    return routinePeriodModel.findMany({
      where: {
        teacherId: filters.teacherId ?? { not: null },
        subjectId: filters.subjectId ?? { not: null },
        slot: { isBreak: false },
        routine: { isActive: true },
      },
      select: {
        dayOfWeek: true,
        teacherId: true,
        subjectId: true,
        teacher: { select: { fullname: true } },
        subject: { select: { name: true } },
        slot: { select: { startTime: true, endTime: true } },
        routine: {
          select: { classId: true, sectionId: true, effectiveFrom: true, effectiveUntil: true },
        },
      },
    }) as Promise<TeachingRoutinePeriod[]>;
  }
}

export type TeachingRoutinePeriod = {
  dayOfWeek: string;
  teacherId: string;
  subjectId: string;
  teacher: { fullname: string } | null;
  subject: { name: string } | null;
  slot: { startTime: string; endTime: string };
  routine: {
    classId: string;
    sectionId: string | null;
    effectiveFrom: Date;
    effectiveUntil: Date | null;
  };
};

export type TeacherRoutinePeriod = {
  id: string;
  dayOfWeek: string;
  roomNumber: string | null;
  subjectId: string | null;
  subject: { id: string; name: string; code: string } | null;
  slot: {
    startTime: string;
    endTime: string;
    label: string;
    orderIndex: number;
    isBreak: boolean;
    breakType: string | null;
  };
  routine: {
    id: string;
    classId: string;
    sectionId: string | null;
    academicYear: string;
    effectiveFrom: Date;
    effectiveUntil: Date | null;
    isActive: boolean;
  };
};

export const routineRepository = new RoutineRepository();
