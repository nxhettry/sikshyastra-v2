// Local to the routine module — mirrors the ClassSection shape the exam
// module already derives from Class rows (self-referencing via
// parentClass): a leaf row with no parentClassId is a standalone class,
// one with a parentClassId is a section under that class. Duplicated
// rather than imported because every consumer of this shape in the
// codebase (exam/types.ts, ExamResultManagementView.tsx,
// MarksEntryPanel.tsx) already redefines it locally the same way.
export type RoutineClassOption = {
  id: string;
  className: string;
  sectionName: string;
  parentClassId?: string;
};

export type RoutineSubjectOption = {
  id: string;
  name: string;
  code: string;
  classId: string;
};

export type RoutineTeacherOption = {
  id: string;
  fullname: string;
};
