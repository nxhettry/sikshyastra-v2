import type { MarksSheetData, MarksSheetRow, MarksSheetSummary, SchoolBrand } from "../types";

type ResultRecord = {
  studentId: string;
  marksObtained: number | null;
  fullMarks: number | null;
  passMarks: number | null;
  theoryMarks: number | null;
  practicalMarks: number | null;
  isAbsent: boolean;
};
type RosterStudent = { id: string; fullname: string; profile?: { rollNumber?: string | null } | null };
type SymbolRecord = { studentId: string; symbolNo: string };

const round1 = (n: number) => Math.round(n * 10) / 10;

const totalOf = (r: ResultRecord) =>
  r.theoryMarks != null || r.practicalMarks != null ? (r.theoryMarks ?? 0) + (r.practicalMarks ?? 0) : r.marksObtained;

/** Joins the roster with its results and symbol numbers; students with no result row show as not entered. */
export function mapRecheckToMarksSheetRows(params: {
  roster: RosterStudent[];
  results: ResultRecord[];
  symbols: SymbolRecord[];
}): MarksSheetRow[] {
  const resultsByStudent = new Map(params.results.map((r) => [r.studentId, r]));
  const symbolsByStudent = new Map(params.symbols.map((s) => [s.studentId, s.symbolNo]));
  return params.roster.map((student) => {
    const result = resultsByStudent.get(student.id);
    return {
      id: student.id,
      symbolNo: symbolsByStudent.get(student.id) || null,
      name: student.fullname,
      roll: student.profile?.rollNumber || null,
      theory: result?.theoryMarks ?? null,
      practical: result?.practicalMarks ?? null,
      total: result ? totalOf(result) : null,
      isAbsent: Boolean(result?.isAbsent),
    };
  });
}

function summarize(rows: MarksSheetRow[]): MarksSheetSummary {
  const totals = rows.flatMap((r) => (!r.isAbsent && r.total != null ? [r.total] : []));
  const absent = rows.filter((r) => r.isAbsent).length;
  return {
    students: rows.length,
    entered: totals.length,
    notEntered: rows.length - totals.length - absent,
    absent,
    highest: totals.length ? Math.max(...totals) : null,
    lowest: totals.length ? Math.min(...totals) : null,
    average: totals.length ? round1(totals.reduce((a, b) => a + b, 0) / totals.length) : null,
  };
}

export function mapMarksSheetData(params: {
  rows: MarksSheetRow[];
  results: ResultRecord[];
  school: SchoolBrand;
  exam: { title: string; academicYear?: string | null };
  classLabel: string;
  subjectLabel: string;
}): MarksSheetData {
  const limits = params.results.find((r) => r.fullMarks != null || r.passMarks != null);
  return {
    school: params.school,
    examTitle: params.exam.title,
    academicYear: params.exam.academicYear,
    classLabel: params.classLabel,
    subjectLabel: params.subjectLabel,
    fullMarks: limits?.fullMarks ?? null,
    passMarks: limits?.passMarks ?? null,
    generatedOn: new Date().toISOString().slice(0, 10),
    rows: params.rows,
    summary: summarize(params.rows),
  };
}
