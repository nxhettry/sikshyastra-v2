export const STEPS = ["Exam Details", "Schedule Builder", "Finalize & Publish"] as const;

// Sentinel value stored in the schedule grid (and persisted as `subjectId`) when
// the admin marks a cell as a holiday rather than picking a subject. Subject ids
// are UUIDs so this prefix is collision-free.
export const HOLIDAY_VALUE = "__HOLIDAY__";
export const HOLIDAY_LABEL = "Holiday";

export type GradingBand = { min: number; grade: string; gpa: number };

export const GRADE_SCALE: readonly GradingBand[] = [
  { min: 90, grade: "A+", gpa: 4.0 },
  { min: 80, grade: "A", gpa: 3.6 },
  { min: 70, grade: "B+", gpa: 3.2 },
  { min: 60, grade: "B", gpa: 2.8 },
  { min: 50, grade: "C+", gpa: 2.4 },
  { min: 40, grade: "C", gpa: 2.0 },
  { min: 30, grade: "D", gpa: 1.6 },
  { min: 0, grade: "E", gpa: 0.0 },
];

export const isHoliday = (value: string | null | undefined): boolean =>
  value === HOLIDAY_VALUE;
