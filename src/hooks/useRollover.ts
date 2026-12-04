import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type RolloverStudent = {
  studentUserId: string;
  fullname: string;
  rollNumber: string | null;
  sectionId: string | null;
  sectionName: string | null;
};

export type RolloverGroup = {
  sourceClassId: string;
  sourceClassName: string;
  levelNumber: number | null;
  isFinalLevel: boolean;
  targetClassId: string | null;
  targetClassName: string | null;
  batchId: string;
  batchName: string;
  students: RolloverStudent[];
};

export type RolloverPreview = {
  courseId: string;
  courseTitle: string;
  groups: RolloverGroup[];
  totalStudents: number;
};

export type RolloverDueHandling = "block" | "waive" | "carry_forward";

export type CommitRolloverInput = {
  targetAcademicYearId: string;
  /** Which term of the target year to roll into; omitted uses the year's default. */
  termId?: string;
  dueHandling: RolloverDueHandling;
  includedStudentIds: string[];
};

export type RolloverStudentResult = {
  studentId: string;
  success: boolean;
  skipped?: boolean;
  error?: string;
  /**
   * The promotion itself committed, but the enrollment record could not be
   * moved to match. Rare — the predictable conflicts are caught before
   * anything is written — and it means this student's accounting and
   * academic placement disagree until it is resolved.
   */
  enrollmentSyncError?: string;
};

export type RolloverCommitResult = {
  courseId: string;
  courseTitle: string;
  /** Tags every row this run wrote, so the whole run can be found as a unit. */
  rolloverRunId: string;
  termId: string;
  termName: string;
  results: RolloverStudentResult[];
  succeeded: number;
  skipped: number;
  failed: number;
  enrollmentSyncFailed: number;
};

const fetchPreview = async (courseId: string): Promise<RolloverPreview> => {
  const response = await fetch(`/api/rollover/${courseId}/preview`);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || "Failed to load rollover preview");
  }
  const body = await response.json();
  return body.data;
};

/** Every course level's currently-enrolled students, grouped by batch, with each group's proposed move — read-only, nothing changes until commit. */
export function useRolloverPreview(courseId: string | null) {
  return useQuery({
    queryKey: ["rollover-preview", courseId],
    queryFn: () => fetchPreview(courseId as string),
    enabled: Boolean(courseId),
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

const commitRollover = async ({
  courseId,
  input,
}: {
  courseId: string;
  input: CommitRolloverInput;
}): Promise<RolloverCommitResult> => {
  const response = await fetch(`/api/rollover/${courseId}/commit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.message || "Failed to commit rollover");
  }
  return body.data;
};

export function useCommitRollover() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: commitRollover,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["rollover-preview", variables.courseId] });
      queryClient.invalidateQueries({ queryKey: ["class-roster"] });
      queryClient.invalidateQueries({ queryKey: ["placement-term-grid"] });
      queryClient.invalidateQueries({ queryKey: ["placement-batch-timeline"] });
    },
  });
}
