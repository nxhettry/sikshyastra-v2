// Mirrors the ClassSection derivation used in the routine and exam modules
// (each of those files redefines this locally too — see
// src/app/admin/_components/routine/types.ts, exam/types.ts).
export type ClassTestClassOption = {
  id: string;
  className: string;
  sectionName: string;
  parentClassId?: string;
  academicYear: string;
};

export type ClassTestSubjectOption = {
  id: string;
  name: string;
  code: string;
  classId: string;
};
