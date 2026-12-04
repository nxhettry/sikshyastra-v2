import { useQuery } from "@tanstack/react-query";

export type PlacementStatus = "ACTIVE" | "COMPLETED" | "GRADUATED";

export type PlacementCell = {
  id: string;
  batchId: string;
  batchName: string;
  classId: string;
  className: string;
  levelNumber: number | null;
  status: PlacementStatus;
  studentCount: number;
  rolloverRunId: string | null;
};

export type TermGrid = {
  termId: string;
  termName: string;
  academicYearId: string;
  cells: PlacementCell[];
};

export type BatchTimelineEntry = {
  id: string;
  termId: string;
  termName: string;
  termSequence: number;
  termStartDate: string | null;
  academicYearId: string | null;
  classId: string;
  className: string;
  levelNumber: number | null;
  status: PlacementStatus;
  studentCount: number;
};

const parseErrorBody = async (response: Response, fallbackMessage: string): Promise<never> => {
  const errorBody = await response.json().catch(() => null);
  throw new Error(errorBody?.message || fallbackMessage);
};

const fetchTermGrid = async (termId: string): Promise<TermGrid> => {
  const response = await fetch(`/api/placement/term/${termId}`);
  if (!response.ok) return parseErrorBody(response, "Failed to fetch term placements");
  const body = await response.json();
  return body.data;
};

const fetchBatchTimeline = async (batchId: string): Promise<BatchTimelineEntry[]> => {
  const response = await fetch(`/api/placement/batch/${batchId}/timeline`);
  if (!response.ok) return parseErrorBody(response, "Failed to fetch batch timeline");
  const body = await response.json();
  return body.data || [];
};

/**
 * Which batch sits at which level for a term, with head counts — the read
 * the academics screens render. Head counts move with every admission and
 * transfer, so this is kept short-lived rather than cached like the
 * structural reads.
 */
export function useTermGrid(termId: string | null) {
  return useQuery({
    queryKey: ["placement-term-grid", termId],
    queryFn: () => fetchTermGrid(termId as string),
    enabled: Boolean(termId),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

/** One batch's path across the terms it has sat in, oldest first. */
export function useBatchTimeline(batchId: string | null) {
  return useQuery({
    queryKey: ["placement-batch-timeline", batchId],
    queryFn: () => fetchBatchTimeline(batchId as string),
    enabled: Boolean(batchId),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}
