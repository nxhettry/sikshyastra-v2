import type { AdmitCardBatchData, AdmitCardData, ExamRowPrint, SchoolBrand, StudentPrint } from "../types";
import { buildExamRows, type ExamScheduleRecord } from "./exam-routine";

/** Matches GET /exam/:examId/symbol-numbers[] rows. symbolNo must already be issued — never generated here. */
export type SymbolNumberRecord = {
  studentId: string;
  symbolNo: string;
  examType: string;
  issuedAt: string;
};

export function mapSymbolNumberToAdmitCardData(params: {
  school: SchoolBrand;
  student: StudentPrint;
  examTitle: string;
  symbolNumber: SymbolNumberRecord;
  examRows?: ExamRowPrint[];
  instructions?: string[];
  issueDate?: string | null; // caller-formatted
}): AdmitCardData {
  return {
    school: params.school,
    student: params.student,
    examTitle: params.examTitle,
    examType: params.symbolNumber.examType,
    symbolNo: params.symbolNumber.symbolNo,
    examRows: params.examRows,
    instructions: params.instructions,
    issueDate: params.issueDate ?? null,
  };
}

/**
 * Builds AdmitCardBatchData for a whole class/section at once — every card
 * shares the same exam schedule (examRows), only the student and symbol
 * number differ per card. `subjectNamesById` resolved by the caller, same as
 * mapScheduleToExamRoutineData.
 */
export function mapSymbolNumbersToAdmitCardBatchData(params: {
  school: SchoolBrand;
  examTitle: string;
  examType?: string | null;
  schedules?: ExamScheduleRecord[];
  subjectNamesById?: Record<string, string>;
  instructions?: string[];
  issueDate?: string | null;
  cards: { student: StudentPrint; symbolNo?: string | null }[];
}): AdmitCardBatchData {
  const examRows: ExamRowPrint[] =
    params.schedules && params.subjectNamesById
      ? buildExamRows(params.schedules, params.subjectNamesById)
      : [];
  return {
    school: params.school,
    examTitle: params.examTitle,
    examType: params.examType ?? null,
    examRows,
    instructions: params.instructions,
    issueDate: params.issueDate ?? null,
    cards: params.cards,
  };
}
