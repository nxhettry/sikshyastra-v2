export type ClassSection = {
  id: string;
  className: string;
  sectionName: string;
  parentClassId?: string;
};

export type Subject = {
  id: string;
  name: string;
  code: string;
  classId: string;
};

export type AcademicYearOption = {
  id: string;
  title: string;
};

export const EXAM_TYPES = ["TERMINAL", "FINAL", "PRE_BOARD", "UNIT_TEST", "OTHER"] as const;
export type ExamType = (typeof EXAM_TYPES)[number];

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  TERMINAL: "Terminal",
  FINAL: "Final / Annual",
  PRE_BOARD: "Pre-board",
  UNIT_TEST: "Unit test",
  OTHER: "Other",
};

export type ScheduleMap = Record<string, Record<string, string>>;
