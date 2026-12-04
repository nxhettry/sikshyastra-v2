import {
  CreateRoutineDto,
  CreateSlotDto,
  UpdateRoutineDto,
  UpdateSlotDto,
  UpsertPeriodsDto,
  CopyDayDto,
} from "./routine.dto";
import { ClassRoutineRecord, routineRepository } from "./routine.repo";
import { timePeriodsOverlap } from "../../lib/time-overlap";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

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

const parseDateString = (value: string, field: string) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw createServiceError(`Invalid ${field} date format`, 400);
  }
  return parsed;
};

export interface RoutineConflict {
  type: "teacher_overlap" | "room_overlap";
  dayOfWeek: string;
  // The exact cell (in the routine being written) that this conflict
  // belongs to — lets the UI highlight one cell instead of the whole day.
  slotId: string;
  message: string;
  slotLabel: string;
  otherSlotLabel: string;
  otherClassId?: string;
  otherSectionId?: string | null;
}

class RoutineService {
  async getOrNull(classId: string, sectionId: string | undefined, academicYear: string) {
    return routineRepository.findByIdentity(classId, sectionId, academicYear);
  }

  /** Create-or-return: the (classId, sectionId, academicYear) unique key makes this naturally idempotent. */
  async ensureRoutine(data: CreateRoutineDto, actorId?: string): Promise<ClassRoutineRecord> {
    const existing = await routineRepository.findByIdentity(
      data.classId,
      data.sectionId,
      data.academicYear
    );
    if (existing) return existing;

    const effectiveFrom = parseDateString(data.effectiveFrom, "effectiveFrom");
    const effectiveUntil = data.effectiveUntil
      ? parseDateString(data.effectiveUntil, "effectiveUntil")
      : null;

    if (effectiveUntil && effectiveUntil <= effectiveFrom) {
      throw createServiceError("effectiveUntil must be after effectiveFrom", 400);
    }

    return routineRepository.create({
      classId: data.classId,
      sectionId: data.sectionId ?? null,
      academicYear: data.academicYear,
      effectiveFrom,
      effectiveUntil,
      notes: data.notes ?? null,
      createdBy: actorId,
      updatedBy: actorId,
    });
  }

  async getById(routineId: string): Promise<ClassRoutineRecord> {
    const routine = await routineRepository.findById(routineId);
    if (!routine) throw createServiceError("Routine not found", 404);
    return routine;
  }

  async updateRoutine(routineId: string, data: UpdateRoutineDto, actorId?: string) {
    await this.getById(routineId);

    const patch: Record<string, unknown> = { updatedBy: actorId };
    if (data.effectiveFrom !== undefined) {
      patch.effectiveFrom = parseDateString(data.effectiveFrom, "effectiveFrom");
    }
    if (data.effectiveUntil !== undefined) {
      patch.effectiveUntil = data.effectiveUntil
        ? parseDateString(data.effectiveUntil, "effectiveUntil")
        : null;
    }
    if (data.notes !== undefined) patch.notes = data.notes;
    if (data.isActive !== undefined) patch.isActive = data.isActive;

    return routineRepository.updateById(routineId, patch);
  }

  async createSlot(routineId: string, data: CreateSlotDto) {
    await this.getById(routineId);
    const nextIndex = (await routineRepository.maxOrderIndex(routineId)) + 1;

    return routineRepository.createSlot({
      routineId,
      orderIndex: nextIndex,
      label: data.label,
      startTime: data.startTime,
      endTime: data.endTime,
      isBreak: data.isBreak ?? false,
      breakType: data.breakType ?? null,
    });
  }

  async updateSlot(routineId: string, slotId: string, data: UpdateSlotDto) {
    const slot = await routineRepository.findSlotById(slotId);
    if (!slot || slot.routineId !== routineId) {
      throw createServiceError("Slot not found", 404);
    }

    const patch: Record<string, unknown> = {};
    if (data.label !== undefined) patch.label = data.label;
    if (data.startTime !== undefined) patch.startTime = data.startTime;
    if (data.endTime !== undefined) patch.endTime = data.endTime;
    if (data.isBreak !== undefined) patch.isBreak = data.isBreak;
    if (data.breakType !== undefined) patch.breakType = data.breakType;
    if (data.orderIndex !== undefined) patch.orderIndex = data.orderIndex;

    const nextStart = (patch.startTime as string) ?? slot.startTime;
    const nextEnd = (patch.endTime as string) ?? slot.endTime;
    if (nextEnd <= nextStart) {
      throw createServiceError("End time must be after start time", 400);
    }

    return routineRepository.updateSlot(slotId, patch);
  }

  /** How many cells this delete will clear, so the caller can show a confirmation before actually deleting. */
  async previewSlotDelete(routineId: string, slotId: string) {
    const routine = await this.getById(routineId);
    const slot = routine.slots.find((s) => s.id === slotId);
    if (!slot) throw createServiceError("Slot not found", 404);

    const affectedCellCount = routine.periods.filter((p) => p.slotId === slotId).length;
    return { slot, affectedCellCount };
  }

  async deleteSlot(routineId: string, slotId: string) {
    const slot = await routineRepository.findSlotById(slotId);
    if (!slot || slot.routineId !== routineId) {
      throw createServiceError("Slot not found", 404);
    }
    await routineRepository.deleteSlot(slotId);
    return { message: "Slot deleted" };
  }

  /**
   * Checks every cell's teacher against every OTHER teacher-booked period in
   * the school on the same day (cross-class — see RoutinePeriod's
   * (schoolId, teacherId, dayOfWeek) index), excluding the cell's own
   * existing row if it already exists. Room conflicts are collected the
   * same way but never block — they're informational only.
   */
  private async collectConflicts(
    routine: ClassRoutineRecord,
    cells: UpsertPeriodsDto["periods"]
  ): Promise<RoutineConflict[]> {
    const slotsById = new Map(routine.slots.map((slot) => [slot.id, slot]));
    const conflicts: RoutineConflict[] = [];

    for (const cell of cells) {
      const slot = slotsById.get(cell.slotId);
      if (!slot) {
        throw createServiceError(`Slot ${cell.slotId} does not belong to this routine`, 400);
      }

      const existing = routine.periods.find(
        (p) => p.slotId === cell.slotId && p.dayOfWeek === cell.dayOfWeek
      );

      if (cell.teacherId) {
        const otherBookings = await routineRepository.findTeacherPeriodsOnDay(
          cell.teacherId,
          cell.dayOfWeek,
          existing ? [existing.id] : []
        );

        for (const booking of otherBookings) {
          if (booking.routineId === routine.id && booking.slotId === cell.slotId) continue;
          if (!timePeriodsOverlap(slot.startTime, slot.endTime, booking.slot.startTime, booking.slot.endTime)) {
            continue;
          }

          conflicts.push({
            type: "teacher_overlap",
            dayOfWeek: cell.dayOfWeek,
            slotId: cell.slotId,
            message: `Teacher is already booked for "${booking.slot.label}" on ${cell.dayOfWeek} in another class.`,
            slotLabel: slot.label,
            otherSlotLabel: booking.slot.label,
            otherClassId: booking.routine.classId,
            otherSectionId: booking.routine.sectionId,
          });
        }
      }
    }

    return conflicts;
  }

  async upsertPeriods(routineId: string, data: UpsertPeriodsDto) {
    const routine = await this.getById(routineId);
    const conflicts = await this.collectConflicts(routine, data.periods);

    const hardConflicts = conflicts.filter((c) => c.type === "teacher_overlap");
    if (data.dryRun) {
      return { periods: [], conflicts };
    }

    if (hardConflicts.length > 0 && !data.acknowledgeConflicts) {
      throw createServiceError(
        "Scheduling conflicts detected. Review and confirm to proceed.",
        409,
        { conflicts }
      );
    }

    const written = [];
    for (const cell of data.periods) {
      written.push(
        await routineRepository.upsertPeriod({
          routineId,
          slotId: cell.slotId,
          dayOfWeek: cell.dayOfWeek,
          subjectId: cell.subjectId ?? null,
          teacherId: cell.teacherId ?? null,
          roomNumber: cell.roomNumber ?? null,
          notes: cell.notes ?? null,
        })
      );
    }

    return { periods: written, conflicts };
  }

  async copyDay(routineId: string, data: CopyDayDto) {
    const routine = await this.getById(routineId);
    const sourceCells = routine.periods
      .filter((p) => p.dayOfWeek === data.fromDay)
      .map((p) => ({
        slotId: p.slotId,
        subjectId: p.subjectId,
        teacherId: p.teacherId,
        roomNumber: p.roomNumber,
        notes: p.notes,
      }));

    if (sourceCells.length === 0) {
      return { periods: [], conflicts: [] };
    }

    const allTargetCells = data.toDays.flatMap((day) =>
      sourceCells.map((cell) => ({ ...cell, dayOfWeek: day }))
    );

    return this.upsertPeriods(routineId, {
      periods: allTargetCells,
      acknowledgeConflicts: data.acknowledgeConflicts,
    });
  }
}

export const routineService = new RoutineService();
