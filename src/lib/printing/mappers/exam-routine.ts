import type { ExamRoutineData, ExamRowPrint, SchoolBrand } from "../types";
import { bsSuffix } from "@/lib/bs-format";

/** Matches GET /exam/:examId's schedules[] (serializeSchedule) — subjectId is a raw, unresolved id. */
export type ExamScheduleRecord = {
  id: string;
  examDate: string; // plain "YYYY-MM-DD" string — never parsed inside the template
  subjectId: string | null;
  startTime: string | null;
  endTime: string | null;
  room: string | null;
};

function formatExamDate(isoDate: string): { date: string; day: string } {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { date: isoDate, day: "" };
  }
  return {
    date: `${parsed.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}${bsSuffix(parsed)}`,
    day: parsed.toLocaleDateString("en-US", { weekday: "long" }),
  };
}

/**
 * Shared row-builder: turns raw ExamSchedule rows (with only a subjectId) into
 * print-ready ExamRowPrint[]. Used by both the exam-routine and admit-card
 * mappers so a class's schedule renders identically in each document.
 */
export function buildExamRows(
  schedules: ExamScheduleRecord[],
  subjectNamesById: Record<string, string>
): ExamRowPrint[] {
  return [...schedules]
    .sort((a, b) => (a.examDate === b.examDate ? 0 : a.examDate < b.examDate ? -1 : 1))
    .map((schedule) => {
      const { date, day } = formatExamDate(schedule.examDate);
      return {
        id: schedule.id,
        date,
        day,
        subject: (schedule.subjectId && subjectNamesById[schedule.subjectId]) || "—",
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        room: schedule.room,
      };
    });
}

/**
 * Builds ExamRoutineData for one class/section's schedule rows. `subjectNamesById`
 * must be resolved by the caller (e.g. from the subject list API) — ExamSchedule
 * only stores a raw subjectId.
 */
export function mapScheduleToExamRoutineData(params: {
  school: SchoolBrand;
  examTitle: string;
  examType?: string | null;
  academicYear: string;
  termLabel?: string | null;
  classLabel: string;
  sectionLabel?: string | null;
  schedules: ExamScheduleRecord[];
  subjectNamesById: Record<string, string>;
  instructions?: string[];
}): ExamRoutineData {
  const rows: ExamRowPrint[] = buildExamRows(params.schedules, params.subjectNamesById);

  return {
    school: params.school,
    examTitle: params.examTitle,
    examType: params.examType,
    academicYear: params.academicYear,
    termLabel: params.termLabel,
    classLabel: params.classLabel,
    sectionLabel: params.sectionLabel,
    rows,
    instructions: params.instructions,
  };
}
