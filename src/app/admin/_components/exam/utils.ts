import { GRADE_SCALE } from "./constants";
import { bsSuffix } from "@/lib/bs-format";

export const formatDate = (value: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}${bsSuffix(value)}`;
};

export const formatLongDate = (value: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  })}${bsSuffix(value)}`;
};

const toIsoDay = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Inclusive day-range generator. Returns ISO yyyy-mm-dd strings.
// Caps at 90 days to defend the table from a typo'd century-long range.
export const enumerateDays = (startDate: string, endDate: string): string[] => {
  if (!startDate || !endDate) return [];
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];
  if (end.getTime() < start.getTime()) return [toIsoDay(start)];

  const days: string[] = [];
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);
  const last = new Date(end);
  last.setHours(0, 0, 0, 0);
  let safety = 0;
  while (cursor.getTime() <= last.getTime() && safety < 90) {
    days.push(toIsoDay(cursor));
    cursor.setDate(cursor.getDate() + 1);
    safety += 1;
  }
  return days;
};

export type GradingBand = { min: number; grade: string; gpa: number };

/**
 * Compute grade + GPA from raw marks. Falls back to the hard-coded GRADE_SCALE
 * when no custom scale is provided. Bands are read in descending `min` order
 * (matches what the backend persists), so the first band whose `min` is ≤
 * percentage wins.
 */
export const computeGrade = (
  marksObtained: number | null,
  fullMarks: number | null,
  scale?: readonly GradingBand[] | null,
) => {
  if (marksObtained === null || fullMarks === null || fullMarks <= 0) {
    return { grade: null, gradePoint: null };
  }
  const bands =
    scale && scale.length > 0
      ? [...scale].sort((a, b) => b.min - a.min)
      : GRADE_SCALE;
  const percentage = (marksObtained / fullMarks) * 100;
  const match = bands.find((row) => percentage >= row.min) ?? bands.at(-1);
  return match
    ? { grade: match.grade, gradePoint: match.gpa }
    : { grade: null, gradePoint: null };
};

export const getEntityId = (value: unknown): string => {
  if (!value || typeof value !== "object") return "";
  const record = value as { id?: unknown; _id?: unknown };
  if (typeof record.id === "string") return record.id;
  if (typeof record._id === "string") return record._id;
  return "";
};
