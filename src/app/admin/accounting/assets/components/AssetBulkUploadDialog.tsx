"use client";

import { useMemo } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BulkUploadDialog } from "@/components/bulk-upload/BulkUploadDialog";
import { useAssetBulkUpload } from "@/hooks/general-ledger/use-general-ledger";
import { ASSET_BULK_INSTRUCTIONS, BULK_ASSET_COLUMNS } from "@/lib/asset-bulk/columns";
import type { AccountRef, BulkAssetRow } from "@/service/general-ledger/types";

interface AssetBulkUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fixedAssetAccounts: AccountRef[];
  depreciationAccounts: AccountRef[];
}

export function AssetBulkUploadDialog({
  open,
  onOpenChange,
  fixedAssetAccounts,
  depreciationAccounts,
}: AssetBulkUploadDialogProps) {
  const { validate, commit } = useAssetBulkUpload();

  const template = useMemo(
    () => ({
      columns: BULK_ASSET_COLUMNS,
      sheetName: "Assets",
      fileName: "asset-bulk-template.xlsx",
      instructions: ASSET_BULK_INSTRUCTIONS,
      referenceSections: [
        {
          title: "Valid Fixed Asset Accounts (code — name)",
          values: fixedAssetAccounts.map((a) => `${a.code} — ${a.name}`),
        },
        {
          title: "Valid Depreciation Accounts (code — name)",
          values: depreciationAccounts.map((a) => `${a.code} — ${a.name}`),
        },
      ],
    }),
    [fixedAssetAccounts, depreciationAccounts],
  );

  return (
    <BulkUploadDialog<BulkAssetRow, { created: number }>
      open={open}
      onOpenChange={onOpenChange}
      title="Bulk Upload Assets"
      description="Download the template, fill in one asset per row, then upload it for validation before importing. Assets are registered for tracking/depreciation only — no acquisition journal entry is posted."
      template={template}
      previewColumns={[
        { key: "tag", header: "Tag" },
        { key: "name", header: "Name" },
        { key: "category", header: "Category" },
        { key: "cost", header: "Cost" },
        { key: "assetAccountName", header: "Fixed Asset Account" },
      ]}
      validation={validate}
      commit={commit}
      renderResult={(result, reset) => (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div>
              <p className="font-medium text-emerald-800">
                {result.created} asset{result.created === 1 ? "" : "s"} registered
              </p>
              <p className="text-sm text-emerald-700">
                They now appear in the asset register and are ready for future depreciation runs.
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
