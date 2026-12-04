"use client";

import { useCallback, useMemo, useState } from "react";
import { FileDown, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBulkDeviceLink } from "@/hooks/useAttendanceDevice";
import type { BulkColumn } from "@/lib/bulk-upload/columns";
import { downloadBulkTemplate, parseBulkWorkbook } from "@/lib/bulk-upload/workbook";
import { cn } from "@/lib/utils";
import type { BulkLinkResult, BulkLinkRowInput, BulkRowStatus } from "@/service/attendance-device/api";
import { DIALOG_CLASS } from "./LinkDialog";

const SHEET = "Device links";
const MAX_ROWS = 2000;

const COLUMNS: BulkColumn[] = [
  { key: "deviceUserId", header: "Device ID", required: true, example: "23" },
  { key: "userIdentifier", header: "Admission no / Username / Phone", required: true, example: "2081-0042" },
];

const STATUS_STYLE: Record<BulkRowStatus, { label: string; className: string }> = {
  ok: { label: "Ready", className: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
  unchanged: { label: "Already linked", className: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200" },
  conflict: { label: "Conflict", className: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200" },
  not_found: { label: "Not found", className: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" },
};

const downloadTemplate = () =>
  downloadBulkTemplate({
    columns: COLUMNS,
    sheetName: SHEET,
    fileName: "device-id-links.xlsx",
    instructions: [
      "One row per person. Device ID is the user ID shown on the biometric device.",
      "Identify the person by admission number (students), username or phone number.",
      "Rows with problems are skipped; fix them and upload just those rows again.",
    ],
    referenceSections: [],
  });

function BulkLinkBody({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<BulkLinkRowInput[]>([]);
  const [sheetRowNumbers, setSheetRowNumbers] = useState<number[]>([]);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<BulkLinkResult | null>(null);
  const bulkLink = useBulkDeviceLink();

  const preview = useCallback(
    async (input: BulkLinkRowInput[]) => {
      try {
        setResult(await bulkLink.mutateAsync({ rows: input, confirm: false }));
      } catch {
        setResult(null);
      }
    },
    [bulkLink]
  );

  const onFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setFileName(file.name);
      setResult(null);
      const parsed = await parseBulkWorkbook(file, COLUMNS, SHEET);
      const complete = parsed.filter((row) => row.deviceUserId !== undefined && row.userIdentifier !== undefined);
      const input = complete.map((row) => ({
        deviceUserId: String(row.deviceUserId),
        userIdentifier: String(row.userIdentifier),
      }));
      if (input.length === 0) {
        toast.error("No rows with both a device ID and a person were found.");
        return;
      }
      if (input.length > MAX_ROWS) {
        toast.error(`Upload at most ${MAX_ROWS} rows at a time.`);
        return;
      }
      setRows(input);
      setSheetRowNumbers(complete.map((row) => row.rowNumber));
      await preview(input);
    },
    [preview]
  );

  const apply = useCallback(async () => {
    try {
      const applied = await bulkLink.mutateAsync({ rows, confirm: true });
      if (applied.applied) onClose();
      else setResult(applied);
    } catch {
      // Error already shown by the mutation.
    }
  }, [bulkLink, onClose, rows]);

  const problemRows = useMemo(() => result?.rows.filter((row) => row.status !== "ok") ?? [], [result]);
  const okRows = result?.summary.ok ?? 0;
  const counts = useMemo<Record<BulkRowStatus, number>>(
    () => ({
      ok: result?.summary.ok ?? 0,
      unchanged: result?.summary.unchanged ?? 0,
      conflict: result?.summary.conflict ?? 0,
      not_found: result?.summary.notFound ?? 0,
    }),
    [result]
  );

  return (
    <>
      <DialogHeader>
        <DialogTitle>Bulk link device IDs</DialogTitle>
        <DialogDescription>Upload a CSV or Excel file. You will see what happens to every row before anything is saved.</DialogDescription>
      </DialogHeader>

      <div className="flex-1 space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="gap-2" onClick={downloadTemplate}>
            <FileDown className="h-4 w-4" /> Template
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <label className="cursor-pointer">
              <Upload className="h-4 w-4" /> {fileName || "Choose file"}
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(event) => {
                  void onFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          </Button>
        </div>

        {bulkLink.isPending && !result && (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2 text-sm">
              {(Object.keys(STATUS_STYLE) as BulkRowStatus[]).map((status) => (
                <Badge key={status} className={STATUS_STYLE[status].className}>
                  {STATUS_STYLE[status].label}: {counts[status]}
                </Badge>
              ))}
            </div>
            {problemRows.length > 0 && (
              <div className="max-h-64 overflow-auto rounded-md border dark:border-gray-700">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-gray-50 text-left text-xs uppercase text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                    <tr>
                      <th className="px-3 py-2">Row</th>
                      <th className="px-3 py-2">Device ID</th>
                      <th className="px-3 py-2">Person</th>
                      <th className="px-3 py-2">Problem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-gray-700">
                    {problemRows.map((row) => (
                      <tr key={row.row}>
                        <td className="px-3 py-2 text-gray-500">{sheetRowNumbers[row.row - 1] ?? row.row}</td>
                        <td className="px-3 py-2">#{row.deviceUserId}</td>
                        <td className="px-3 py-2">{row.fullname ?? row.userIdentifier}</td>
                        <td className="px-3 py-2 text-gray-600 dark:text-gray-300">{row.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {okRows > 0
                ? `${okRows} row${okRows === 1 ? "" : "s"} will be linked. Rows with problems are skipped.`
                : "Nothing to link. Fix the rows above and upload again."}
            </p>
          </div>
        )}
      </div>

      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={onClose} disabled={bulkLink.isPending}>
          Cancel
        </Button>
        <Button onClick={apply} disabled={!result || okRows === 0 || bulkLink.isPending}>
          {bulkLink.isPending && result && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Link {okRows} row{okRows === 1 ? "" : "s"}
        </Button>
      </DialogFooter>
    </>
  );
}

export function BulkLinkDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className={cn(DIALOG_CLASS, "sm:max-w-2xl")}>{open && <BulkLinkBody onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}
