import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import type { BulkUploadValidation } from "@/lib/bulk-upload/types";

// Bulk import — see bulkBookRowSchema on the backend. Every cell is a loose
// string (the spreadsheet parser hands back exactly what's in the file); the
// bulk-validate endpoint does the real parsing/type-checking per row.
export interface BulkBookRow {
  rowNumber: number;
  title?: string;
  author?: string;
  isbn?: string;
  categoryName?: string;
  description?: string;
  publisher?: string;
  publishedYear?: string;
  publishedYearBs?: string;
  /** AD "YYYY-MM-DD" day. */
  acquisitionDate?: string;
  /** BS "YYYY/MM/DD" day — the shape academic-year's nepaliDateSchema accepts. */
  acquisitionDateBs?: string;
  language?: string;
  quantity?: string;
}

export interface BookBulkExtra {
  missingCategories: string[];
}

export interface BookBulkCommitResult {
  created: number;
  totalCopies: number;
}

export const useBookBulkUpload = () => {
  const queryClient = useQueryClient();

  const validate = useMutation({
    mutationFn: (rows: BulkBookRow[]) =>
      apiClient.post<BulkUploadValidation<BookBulkExtra>>("/admin/library/books/bulk-validate", { rows }),
  });

  const commit = useMutation({
    mutationFn: (rows: BulkBookRow[]) =>
      apiClient.post<BookBulkCommitResult>("/admin/library/books/bulk-commit", { rows }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library", "books"] });
      queryClient.invalidateQueries({ queryKey: ["library", "stats"] });
    },
  });

  return { validate, commit };
};
