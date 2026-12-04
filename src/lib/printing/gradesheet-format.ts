import type { GradesheetData, GradesheetRow, GradesheetSubject } from './types';

/** Shared by the print template, PDF and Excel exports so all three always show identical columns and values. */
export const formatMark = (m: GradesheetRow['marks'][number]) => (m == null ? '—' : String(m));
export const formatPercent = (p: number | null) => (p == null ? '—' : `${p}%`);
export const formatTotal = (r: GradesheetRow) => `${r.totalObtained}/${r.totalFull}`;
export const formatAverage = (n: number | null) => (n == null ? '—' : String(n));

export const subjectHeaderLines = (s: GradesheetSubject) =>
  [s.name, s.code, s.fullMarks != null ? `FM ${s.fullMarks}` : null].filter((v): v is string => Boolean(v && v.trim()));

export const GRADESHEET_LEAD_HEADERS = ['Rank', 'Roll', 'Student Name'] as const;
export const GRADESHEET_TAIL_HEADERS = ['Total', '%', 'GPA', 'Grade', 'Result'] as const;

export const gradesheetLeadCells = (r: GradesheetRow) => [r.rank != null ? String(r.rank) : '—', r.roll, r.name];
export const gradesheetTailCells = (r: GradesheetRow) => [formatTotal(r), formatPercent(r.percentage), r.gpa.toFixed(2), r.grade || '—', r.result];

export const gradesheetSummaryItems = ({ summary: s }: GradesheetData): [string, string][] => [
  ['Students', String(s.students)],
  ['Passed', String(s.passed)],
  ['Failed', String(s.failed)],
  ['Absent', String(s.absent)],
  ['Incomplete', String(s.incomplete)],
  ['Pass rate', formatPercent(s.passPercentage)],
  ['Class average', formatPercent(s.averagePercentage)],
  ['Highest total', s.highestTotal != null ? String(s.highestTotal) : '—'],
];
