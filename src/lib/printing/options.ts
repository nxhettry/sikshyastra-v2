import type { PrintKind, PrintOptions, PrintPartKey } from './types';

export const PRINT_PART_LABELS: Record<PrintPartKey, string> = {
  logo: 'School logo',
  motto: 'Motto',
  contact: 'Address & contact',
  footer: 'Footer note',
  signature: 'Signatures',
  schedule: 'Exam schedule',
  rollNo: 'Roll number',
  photo: 'Student photo',
  instructions: 'Instructions',
  symbolNo: 'Symbol number',
  feeTable: 'Fee line items',
  totals: 'Totals breakdown',
  paymentMethod: 'Payment method',
  pan: 'PAN number',
  teacher: 'Teacher names',
  room: 'Room numbers',
  subjectCode: 'Subject codes',
  passMarks: 'Pass marks column',
  theoryPractical: 'Theory / Practical split',
  grade: 'Subject grades',
  gpa: 'GPA & overall grade',
  rank: 'Rank',
  attendance: 'Attendance',
  remarks: 'Remarks',
};

/** Only parts a template of this kind actually renders — the dialog lists exactly these. */
export const PRINT_PARTS_BY_KIND: Record<PrintKind, PrintPartKey[]> = {
  feeBill: ['logo', 'motto', 'contact', 'feeTable', 'totals', 'paymentMethod', 'pan', 'signature', 'footer'],
  classRoutine: ['logo', 'motto', 'contact', 'teacher', 'room', 'signature', 'footer'],
  examRoutine: ['logo', 'motto', 'contact', 'room', 'instructions', 'signature', 'footer'],
  admitCard: ['logo', 'motto', 'contact', 'symbolNo', 'rollNo', 'photo', 'schedule', 'room', 'instructions', 'signature', 'footer'],
  admitCardBatch: ['logo', 'motto', 'contact', 'symbolNo', 'rollNo', 'photo', 'schedule', 'room', 'instructions', 'signature'],
  reportCard: ['logo', 'motto', 'contact', 'photo', 'rollNo', 'symbolNo', 'subjectCode', 'passMarks', 'theoryPractical', 'grade', 'gpa', 'rank', 'attendance', 'remarks', 'totals', 'instructions', 'signature', 'footer'],
  reportCardBatch: ['logo', 'motto', 'contact', 'photo', 'rollNo', 'symbolNo', 'subjectCode', 'passMarks', 'theoryPractical', 'grade', 'gpa', 'rank', 'attendance', 'remarks', 'totals', 'instructions', 'signature', 'footer'],
};

export const isPartShown = (options: PrintOptions | undefined, part: PrintPartKey) => options?.[part] !== false;
