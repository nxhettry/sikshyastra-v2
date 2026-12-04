import type { ClassRoutineData, RoutineCell, RoutineSlotPrint, SchoolBrand } from "../types";

/** Matches GET /routine/:routineId's periods[] (subject/teacher already joined server-side). */
export type RoutinePeriodRecord = {
  slotId: string;
  dayOfWeek: string;
  roomNumber: string | null;
  notes: string | null;
  subject: { id: string; name: string; code: string } | null;
  teacher: { id: string; fullname: string } | null;
};

/** Matches GET /routine/:routineId's slots[] (already sorted by orderIndex). */
export type RoutineSlotRecord = {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  isBreak: boolean;
  breakType: string | null;
};

const SCHOOL_WEEK = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday"];

/** Sunday–Friday always; Saturday only when the routine actually schedules it. */
function resolvePrintDays(periods: RoutinePeriodRecord[]): string[] {
  return periods.some((p) => p.dayOfWeek === "saturday") ? [...SCHOOL_WEEK, "saturday"] : SCHOOL_WEEK;
}

export function mapRoutineToClassRoutineData(params: {
  school: SchoolBrand;
  classLabel: string;
  sectionLabel?: string | null;
  academicYear: string;
  termLabel?: string | null;
  effectiveFrom?: string | null; // caller-formatted
  notes?: string | null;
  slots: RoutineSlotRecord[];
  periods: RoutinePeriodRecord[];
  days?: string[];
}): ClassRoutineData {
  const days = params.days ?? resolvePrintDays(params.periods);
  const periodsBySlot = new Map<string, RoutinePeriodRecord[]>();
  for (const period of params.periods) {
    const list = periodsBySlot.get(period.slotId) ?? [];
    list.push(period);
    periodsBySlot.set(period.slotId, list);
  }

  const rows: RoutineSlotPrint[] = params.slots.map((slot) => {
    const slotPeriods = periodsBySlot.get(slot.id) ?? [];
    const daysMap: Record<string, RoutineCell | undefined> = {};
    for (const day of days) {
      const period = slotPeriods.find((p) => p.dayOfWeek === day);
      daysMap[day] = period
        ? {
            subject: period.subject?.name ?? null,
            teacher: period.teacher?.fullname ?? null,
            room: period.roomNumber,
            notes: period.notes,
          }
        : undefined;
    }
    return {
      id: slot.id,
      label: slot.label,
      startTime: slot.startTime,
      endTime: slot.endTime,
      isBreak: slot.isBreak,
      breakType: slot.breakType,
      days: daysMap,
    };
  });

  return {
    school: params.school,
    classLabel: params.classLabel,
    sectionLabel: params.sectionLabel,
    academicYear: params.academicYear,
    termLabel: params.termLabel,
    effectiveFrom: params.effectiveFrom,
    notes: params.notes,
    days,
    rows,
  };
}
