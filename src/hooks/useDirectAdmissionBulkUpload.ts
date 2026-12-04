import { useCallback, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { accountingApi } from "@/service/accounting/api";
import type {
  BulkDirectAdmissionCommitResponse,
  BulkDirectAdmissionRow,
} from "@/service/accounting/api";

const PAGE_SIZE = 100;

export interface DirectAdmissionCommitProgress {
  processed: number;
  total: number;
  succeeded: number;
  failed: number;
}

/**
 * Mode 2's commit is paginated/resumable (see accounting.bulk-admission.service.ts) —
 * a distinct shape from Mode 1's single-shot commit — so this hook drives the
 * cursor loop itself and exposes one runFullCommit() call with progress updates,
 * rather than forcing it into useStudentBulkUpload's single-mutation shape.
 */
export const useDirectAdmissionBulkUpload = () => {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState<DirectAdmissionCommitProgress | null>(null);
  const [isCommitting, setIsCommitting] = useState(false);

  const validate = useMutation({
    mutationFn: (rows: BulkDirectAdmissionRow[]) =>
      accountingApi.validateBulkDirectAdmissions(rows),
  });

  const runFullCommit = useCallback(
    async (rows: BulkDirectAdmissionRow[]): Promise<BulkDirectAdmissionCommitResponse> => {
      setIsCommitting(true);
      setProgress({ processed: 0, total: rows.length, succeeded: 0, failed: 0 });

      try {
        let cursor = 0;
        let last: BulkDirectAdmissionCommitResponse | null = null;
        let processed = 0;
        let hasMore = true;

        while (hasMore) {
          const page = await accountingApi.commitBulkDirectAdmissions(rows, cursor, PAGE_SIZE);
          last = page;
          processed += page.processed;
          // succeeded/failed on the response are batch-wide totals (recomputed
          // from the DB each call), not per-page deltas — use them directly.
          setProgress({ processed, total: rows.length, succeeded: page.succeeded, failed: page.failed });

          hasMore = page.processed > 0 && page.remaining > 0;
          cursor += page.processed;
        }

        queryClient.invalidateQueries({ queryKey: ["accounting", "students"] });
        return last as BulkDirectAdmissionCommitResponse;
      } finally {
        setIsCommitting(false);
      }
    },
    [queryClient],
  );

  return { validate, runFullCommit, isCommitting, progress };
};
