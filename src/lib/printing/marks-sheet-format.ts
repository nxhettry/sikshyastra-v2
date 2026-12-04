import type { MarksSheetData, MarksSheetRow } from './types';

/** Shared by the on-screen recheck table, print template, PDF and Excel so all four show identical cells. */
export const MARKS_SHEET_HEADERS = ['Symbol Number', 'Name', 'Roll Number', 'Theory Marks', 'Practical Marks', 'Total Marks'] as const;
export const MARKS_SHEET_NAME_COL = MARKS_SHEET_HEADERS.indexOf('Name');
export const MARKS_SHEET_TOTAL_COL = MARKS_SHEET_HEADERS.indexOf('Total Marks');
export const MARKS_SHEET_SIGNATURES = ['Subject Teacher', 'Checked By'] as const;

const ABSENT = 'Absent';
const markCell = (row: MarksSheetRow, value: number | null) => (row.isAbsent ? ABSENT : value == null ? '—' : String(value));

export const marksSheetCells = (row: MarksSheetRow): string[] => [
  row.symbolNo || '—',
  row.name,
  row.roll || '—',
  markCell(row, row.theory),
  markCell(row, row.practical),
  row.isAbsent ? ABSENT : row.total == null ? 'Not entered' : String(row.total),
];

const NBSP = '\u00A0';

/** "FM 100 · PM 40" joined with non-breaking spaces so it never wraps, or null when neither is known. */
export const marksLimitsLine = ({ fullMarks, passMarks }: Pick<MarksSheetData, 'fullMarks' | 'passMarks'>) => {
  const parts = [fullMarks != null && `FM${NBSP}${fullMarks}`, passMarks != null && `PM${NBSP}${passMarks}`].filter(Boolean);
  return parts.length ? parts.join(`${NBSP}·${NBSP}`) : null;
};

/** True when an entered total is below the pass marks, so the checker can double-check it. */
export const isBelowPass = (row: MarksSheetRow, passMarks: number | null) =>
  !row.isAbsent && row.total != null && passMarks != null && row.total < passMarks;

export const marksSheetMetaItems = (d: MarksSheetData): [string, string][] =>
  [
    ['Class', d.classLabel],
    ['Subject', d.subjectLabel],
    d.fullMarks != null ? ['Full Marks', String(d.fullMarks)] : null,
    d.passMarks != null ? ['Pass Marks', String(d.passMarks)] : null,
    d.academicYear ? ['Academic Year', d.academicYear] : null,
    ['Generated', d.generatedOn],
  ].filter((item): item is [string, string] => item !== null);

const orDash = (n: number | null) => (n == null ? '—' : String(n));

export const marksSheetSummaryItems = ({ summary: s }: MarksSheetData): [string, string][] => [
  ['Students', String(s.students)],
  ['Entered', String(s.entered)],
  ['Not entered', String(s.notEntered)],
  ['Absent', String(s.absent)],
  ['Highest', orDash(s.highest)],
  ['Lowest', orDash(s.lowest)],
  ['Average', orDash(s.average)],
];
