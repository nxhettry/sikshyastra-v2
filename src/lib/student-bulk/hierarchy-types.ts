// Mirrors backend/src/lib/student-bulk-shared.ts's MissingHierarchyDiff — the
// distinct set of AcademicYear/Batch/Class/Section names a bulk-upload file
// references that don't exist yet, deduplicated across rows.

export interface MissingAcademicYear {
  title: string;
}

export interface MissingBatch {
  name: string;
  academicYearTitle: string;
}

export interface MissingClass {
  name: string;
  academicYearTitle: string;
  batchName: string;
}

export interface MissingSection {
  name: string;
  parentClassName: string;
  academicYearTitle: string;
  batchName: string;
}

export interface MissingHierarchyDiff {
  academicYears: MissingAcademicYear[];
  batches: MissingBatch[];
  classes: MissingClass[];
  sections: MissingSection[];
}

export const isHierarchyDiffEmpty = (diff: MissingHierarchyDiff | null | undefined): boolean =>
  !diff ||
  (diff.academicYears.length === 0 &&
    diff.batches.length === 0 &&
    diff.classes.length === 0 &&
    diff.sections.length === 0);
