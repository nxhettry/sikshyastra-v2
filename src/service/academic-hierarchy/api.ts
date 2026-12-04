import { apiClient } from "@/lib/api/client";
import type { MissingHierarchyDiff } from "@/lib/student-bulk/hierarchy-types";
import type { NepaliDateSchemaValue } from "@/lib/calendar-date";

export interface HierarchyDiffRow {
  academicYear?: string;
  className?: string;
  sectionName?: string;
  batchName?: string;
}

export interface ResolveMissingAcademicYear {
  title: string;
  englishStartDate: string;
  englishEndDate: string;
  nepaliStartDate: NepaliDateSchemaValue;
  nepaliEndDate: NepaliDateSchemaValue;
}

export interface ResolveMissingBatch {
  name: string;
  academicYearTitle: string;
}

export interface ResolveMissingClass {
  name: string;
  grade: string;
  academicYearTitle: string;
  batchName: string;
}

export interface ResolveMissingSection {
  name: string;
  parentClassName: string;
  academicYearTitle: string;
  batchName: string;
}

export interface ResolveMissingHierarchyPayload {
  academicYears: ResolveMissingAcademicYear[];
  batches: ResolveMissingBatch[];
  classes: ResolveMissingClass[];
  sections: ResolveMissingSection[];
}

export interface ResolveHierarchyOutcome {
  item: unknown;
  status: "created" | "already_exists" | "failed";
  error?: string;
}

export interface ResolveMissingHierarchyResponse {
  academicYears: ResolveHierarchyOutcome[];
  batches: ResolveHierarchyOutcome[];
  classes: ResolveHierarchyOutcome[];
  sections: ResolveHierarchyOutcome[];
}

export const academicHierarchyApi = {
  diff: (rows: HierarchyDiffRow[]) =>
    apiClient.post<MissingHierarchyDiff>("/academic-hierarchy/diff", { rows }),

  resolve: (payload: ResolveMissingHierarchyPayload) =>
    apiClient.post<ResolveMissingHierarchyResponse>("/academic-hierarchy/resolve", payload),
};
