import { apiClient } from "@/lib/api/client";

export type DayOfWeek =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface RoutineSlot {
  id: string;
  routineId: string;
  orderIndex: number;
  label: string;
  startTime: string;
  endTime: string;
  isBreak: boolean;
  breakType: string | null;
}

export interface RoutinePeriod {
  id: string;
  routineId: string;
  slotId: string;
  dayOfWeek: DayOfWeek;
  subjectId: string | null;
  teacherId: string | null;
  roomNumber: string | null;
  notes: string | null;
  subject: { id: string; name: string; code: string } | null;
  teacher: { id: string; fullname: string } | null;
}

export interface ClassRoutine {
  id: string;
  classId: string;
  sectionId: string | null;
  academicYear: string;
  effectiveFrom: string;
  effectiveUntil: string | null;
  isActive: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  slots: RoutineSlot[];
  periods: RoutinePeriod[];
}

export interface RoutineConflict {
  type: "teacher_overlap" | "room_overlap";
  dayOfWeek: DayOfWeek;
  slotId: string;
  message: string;
  slotLabel: string;
  otherSlotLabel: string;
  otherClassId?: string;
  otherSectionId?: string | null;
}

export interface RoutineIdentity {
  classId: string;
  sectionId?: string;
  academicYear: string;
}

export interface CreateRoutineInput extends RoutineIdentity {
  effectiveFrom: string;
  effectiveUntil?: string;
  notes?: string;
}

export interface CreateSlotInput {
  label: string;
  startTime: string;
  endTime: string;
  isBreak?: boolean;
  breakType?: "lunch" | "short" | "assembly";
}

export interface UpdateSlotInput {
  label?: string;
  startTime?: string;
  endTime?: string;
  isBreak?: boolean;
  breakType?: "lunch" | "short" | "assembly" | null;
  orderIndex?: number;
}

export interface PeriodCellInput {
  slotId: string;
  dayOfWeek: DayOfWeek;
  subjectId?: string | null;
  teacherId?: string | null;
  roomNumber?: string | null;
  notes?: string | null;
}

export interface UpsertPeriodsInput {
  periods: PeriodCellInput[];
  acknowledgeConflicts?: boolean;
  dryRun?: boolean;
}

export interface UpsertPeriodsResult {
  periods: RoutinePeriod[];
  conflicts: RoutineConflict[];
}

export interface CopyDayInput {
  fromDay: DayOfWeek;
  toDays: DayOfWeek[];
  acknowledgeConflicts?: boolean;
}

export interface SlotDeletePreview {
  slot: RoutineSlot;
  affectedCellCount: number;
}

const buildQuery = (params: Record<string, string | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) search.append(key, value);
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
};

export interface TeacherTimetablePeriod {
  startTime: string;
  endTime: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  classId: string;
  className: string;
  sectionId?: string;
  sectionName?: string;
  roomNumber?: string;
  isBreak: boolean;
  breakType?: string;
}

export interface TeacherTimetableDay {
  day: DayOfWeek;
  periods: TeacherTimetablePeriod[];
}

export interface TeacherTimetable {
  teacherId: string;
  teacherName: string;
  days: TeacherTimetableDay[];
  generatedAt: string;
}

export const routineApi = {
  myTimetable: () => apiClient.get<TeacherTimetable>(`/routine/teacher/me`),

  teacherTimetable: (teacherId: string) =>
    apiClient.get<TeacherTimetable>(`/routine/teacher/${teacherId}`),

  get: (identity: RoutineIdentity) =>
    apiClient.get<ClassRoutine | null>(
      `/routine${buildQuery({
        classId: identity.classId,
        sectionId: identity.sectionId,
        academicYear: identity.academicYear,
      })}`
    ),

  ensure: (data: CreateRoutineInput) => apiClient.post<ClassRoutine>("/routine", data),

  getById: (routineId: string) => apiClient.get<ClassRoutine>(`/routine/${routineId}`),

  update: (
    routineId: string,
    data: Partial<{
      effectiveFrom: string;
      effectiveUntil: string | null;
      notes: string;
      isActive: boolean;
    }>
  ) => apiClient.put<ClassRoutine>(`/routine/${routineId}`, data),

  createSlot: (routineId: string, data: CreateSlotInput) =>
    apiClient.post<RoutineSlot>(`/routine/${routineId}/slots`, data),

  updateSlot: (routineId: string, slotId: string, data: UpdateSlotInput) =>
    apiClient.patch<RoutineSlot>(`/routine/${routineId}/slots/${slotId}`, data),

  previewSlotDelete: (routineId: string, slotId: string) =>
    apiClient.get<SlotDeletePreview>(`/routine/${routineId}/slots/${slotId}/delete-preview`),

  deleteSlot: (routineId: string, slotId: string) =>
    apiClient.delete<{ message: string }>(`/routine/${routineId}/slots/${slotId}`),

  upsertPeriods: (routineId: string, data: UpsertPeriodsInput) =>
    apiClient.put<UpsertPeriodsResult>(`/routine/${routineId}/periods`, data),

  copyDay: (routineId: string, data: CopyDayInput) =>
    apiClient.post<UpsertPeriodsResult>(`/routine/${routineId}/copy`, data),
};
