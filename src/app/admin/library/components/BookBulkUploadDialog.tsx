"use client";

import { useCallback, useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BulkUploadDialog } from "@/components/bulk-upload/BulkUploadDialog";
import { MissingNamesConfirmDialog } from "@/components/bulk-upload/MissingNamesConfirmDialog";
import { useCategories, useCreateCategory } from "@/hooks/library/useCategories";
import {
  useBookBulkUpload,
  type BookBulkExtra,
  type BulkBookRow,
} from "@/hooks/library/useBookBulkUpload";
import { BOOK_BULK_INSTRUCTIONS, BULK_BOOK_COLUMNS } from "@/lib/book-bulk/columns";
import { ApiClientError } from "@/lib/api/client";

interface BookBulkUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function MissingCategoriesStep({
  names,
  onResolved,
  onCancel,
}: {
  names: string[];
  onResolved: () => void;
  onCancel: () => void;
}) {
  const createCategory = useCreateCategory();
  const [isCreating, setIsCreating] = useState(false);

  const handleConfirm = useCallback(async () => {
    setIsCreating(true);
    try {
      for (const name of names) {
        await createCategory.mutateAsync({ name });
      }
      toast.success("Categories created — re-checking your file...");
      onResolved();
    } catch (error) {
      const message =
        error instanceof ApiClientError || error instanceof Error
          ? error.message
          : "Failed to create the missing categories";
      toast.error(message);
    } finally {
      setIsCreating(false);
    }
  }, [names, createCategory, onResolved]);

  return (
    <MissingNamesConfirmDialog
      itemLabel="categories"
      names={names}
      isPending={isCreating}
      onConfirm={handleConfirm}
      onCancel={onCancel}
    />
  );
}

export function BookBulkUploadDialog({ open, onOpenChange }: BookBulkUploadDialogProps) {
  const { validate, commit } = useBookBulkUpload();
  const { data: categories } = useCategories(true, { enabled: open });

  const template = useMemo(
    () => ({
      columns: BULK_BOOK_COLUMNS,
      sheetName: "Books",
      fileName: "library-book-bulk-template.xlsx",
      instructions: BOOK_BULK_INSTRUCTIONS,
      referenceSections: [
        {
          title: "Valid Categories",
          values: (categories ?? []).map((c) => c.name),
        },
      ],
    }),
    [categories],
  );

  return (
    <BulkUploadDialog<BulkBookRow, { created: number; totalCopies: number }, BookBulkExtra>
      open={open}
      onOpenChange={onOpenChange}
      title="Bulk Upload Books"
      description="Download the template, fill in one title per row, then upload it for validation before importing. Physical copies are added automatically with auto-generated barcodes."
      template={template}
      previewColumns={[
        { key: "title", header: "Title" },
        { key: "author", header: "Author" },
        { key: "categoryName", header: "Category" },
        // Resolved AD day, so a BS entry shows what it converted to. "—" means
        // neither date cell was filled and the copies get today's date.
        { key: "acquisitionDate", header: "Acquisition" },
        { key: "quantity", header: "Copies" },
      ]}
      validation={validate}
      commit={commit}
      missingEntities={{
        isPending: (validation) => (validation.extra?.missingCategories.length ?? 0) > 0,
        render: (validation, onResolved, onCancel) => (
          <MissingCategoriesStep
            names={validation.extra!.missingCategories}
            onResolved={onResolved}
            onCancel={onCancel}
          />
        ),
      }}
      renderResult={(result, reset) => (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div>
              <p className="font-medium text-emerald-800">
                {result.created} book{result.created === 1 ? "" : "s"} added ({result.totalCopies} cop
                {result.totalCopies === 1 ? "y" : "ies"})
              </p>
              <p className="text-sm text-emerald-700">
                They now appear in the catalog, ready to issue.
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={reset}>
            Upload another file
          </Button>
        </div>
      )}
    />
  );
}
