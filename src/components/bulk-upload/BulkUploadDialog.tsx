"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { UseMutationResult } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiClientError } from "@/lib/api/client";
import { downloadBulkTemplate, parseBulkWorkbook, type BulkTemplateConfig } from "@/lib/bulk-upload/workbook";
import type { BulkUploadValidation } from "@/lib/bulk-upload/types";

// Generic bulk-upload dialog shell: template download -> parse -> server-side
// validate (no writes) -> row-by-row review table -> commit. Extracted from
// the original student bulk-upload dialog so every "spreadsheet in, records
// out" flow (Assets, Library books, ...) shares one UI instead of
// re-implementing the same file input / review table / commit-gating logic.
// Feature-specific pieces (columns, validate/commit calls, row preview,
// results screen, optional "missing entity" confirm step) are passed in by
// the caller.

export interface BulkPreviewColumn {
  key: string;
  header: string;
}

export interface MissingEntitiesConfig<Extra> {
  isPending: (validation: BulkUploadValidation<Extra>) => boolean;
  render: (
    validation: BulkUploadValidation<Extra>,
    onResolved: () => void,
    onCancel: () => void,
  ) => React.ReactNode;
}

interface BulkUploadDialogProps<Row extends { rowNumber: number }, CommitResult, Extra = undefined> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  template: BulkTemplateConfig;
  previewColumns: BulkPreviewColumn[];
  validation: UseMutationResult<BulkUploadValidation<Extra>, Error, Row[]>;
  commit: UseMutationResult<CommitResult, Error, Row[]>;
  renderResult: (result: CommitResult, reset: () => void) => React.ReactNode;
  missingEntities?: MissingEntitiesConfig<Extra>;
}

export function BulkUploadDialog<Row extends { rowNumber: number }, CommitResult, Extra = undefined>({
  open,
  onOpenChange,
  title,
  description,
  template,
  previewColumns,
  validation,
  commit,
  renderResult,
  missingEntities,
}: BulkUploadDialogProps<Row, CommitResult, Extra>) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<Row[]>([]);
  const [showOnlyErrors, setShowOnlyErrors] = useState(false);

  const resetState = useCallback(() => {
    setFileName(null);
    setParsedRows([]);
    setShowOnlyErrors(false);
    validation.reset();
    commit.reset();
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [validation, commit]);

  const revalidate = useCallback(
    async (rows: Row[]) => {
      const result = await validation.mutateAsync(rows);
      setShowOnlyErrors(result.summary.invalid > 0);
    },
    [validation],
  );

  const handleClose = useCallback(
    (next: boolean) => {
      if (!next) resetState();
      onOpenChange(next);
    },
    [onOpenChange, resetState],
  );

  const handleDownload = useCallback(() => {
    downloadBulkTemplate(template);
  }, [template]);

  const handleFile = useCallback(
    async (file: File) => {
      commit.reset();
      try {
        const rows = (await parseBulkWorkbook(file, template.columns, template.sheetName)) as Row[];
        if (rows.length === 0) {
          toast.error("No rows found in the uploaded file.");
          return;
        }
        setFileName(file.name);
        setParsedRows(rows);
        await revalidate(rows);
      } catch (error) {
        const message =
          error instanceof ApiClientError || error instanceof Error
            ? error.message
            : "Failed to read the file";
        toast.error(message);
      }
    },
    [template.columns, template.sheetName, revalidate, commit],
  );

  const onFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) void handleFile(file);
    },
    [handleFile],
  );

  const handleMissingResolved = useCallback(async () => {
    await revalidate(parsedRows);
  }, [parsedRows, revalidate]);

  const handleCommit = useCallback(async () => {
    try {
      await commit.mutateAsync(parsedRows);
    } catch (error) {
      const message =
        error instanceof ApiClientError || error instanceof Error
          ? error.message
          : "Failed to import the rows";
      toast.error(message);
    }
  }, [commit, parsedRows]);

  const result = validation.data;
  const summary = result?.summary;
  const needsMissingResolution = Boolean(
    result && missingEntities && missingEntities.isPending(result),
  );

  const visibleRows = useMemo(() => {
    if (!result) return [];
    return showOnlyErrors ? result.rows.filter((r) => !r.valid) : result.rows;
  }, [result, showOnlyErrors]);

  const canCommit = Boolean(summary && summary.total > 0 && summary.invalid === 0 && !needsMissingResolution);
  const isDone = Boolean(commit.data);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-4xl">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-sky-600" />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {isDone && commit.data ? (
            <div className="space-y-4 py-2">{renderResult(commit.data, resetState)}</div>
          ) : needsMissingResolution && result && missingEntities ? (
            missingEntities.render(result, handleMissingResolved, resetState)
          ) : (
            <div className="space-y-4 py-2">
              <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-800">Step 1 — Get the template</p>
                  <p className="text-xs text-slate-500">
                    Includes a Reference sheet with valid values to copy from.
                  </p>
                </div>
                <Button variant="outline" onClick={handleDownload}>
                  <Download className="h-4 w-4" />
                  Download template
                </Button>
              </div>

              <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-800">Step 2 — Upload the filled file</p>
                  <p className="text-xs text-slate-500">
                    {fileName ? `Selected: ${fileName}` : "Accepts .xlsx / .xls files."}
                  </p>
                </div>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    className="hidden"
                    onChange={onFileChange}
                  />
                  <Button
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={validation.isPending}
                  >
                    {validation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    {fileName ? "Choose different file" : "Choose file"}
                  </Button>
                </div>
              </div>

              {summary && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">Total: {summary.total}</Badge>
                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                      Valid: {summary.valid}
                    </Badge>
                    {summary.invalid > 0 && <Badge variant="destructive">Errors: {summary.invalid}</Badge>}
                    {summary.invalid > 0 && (
                      <button
                        type="button"
                        className="ml-auto text-xs font-medium text-sky-700 hover:underline"
                        onClick={() => setShowOnlyErrors((prev) => !prev)}
                      >
                        {showOnlyErrors ? "Show all rows" : "Show only errors"}
                      </button>
                    )}
                  </div>

                  <div className="max-h-[40vh] overflow-auto rounded-lg border border-slate-200">
                    <table className="w-full border-collapse text-sm">
                      <thead className="sticky top-0 bg-slate-100 text-left text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Row</th>
                          {previewColumns.map((col) => (
                            <th key={col.key} className="px-3 py-2">
                              {col.header}
                            </th>
                          ))}
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2">Issues</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRows.map((row) => (
                          <tr
                            key={row.rowNumber}
                            className={`border-t border-slate-100 ${row.valid ? "" : "bg-rose-50/60"}`}
                          >
                            <td className="px-3 py-2 text-slate-500">{row.rowNumber}</td>
                            {previewColumns.map((col) => (
                              <td key={col.key} className="px-3 py-2 text-slate-600">
                                {row.preview[col.key] || <span className="text-slate-400">—</span>}
                              </td>
                            ))}
                            <td className="px-3 py-2">
                              {row.valid ? (
                                <span className="inline-flex items-center gap-1 text-emerald-600">
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Valid
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-600">
                                  <AlertCircle className="h-3.5 w-3.5" /> Error
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-xs text-rose-600">
                              {row.errors.length > 0
                                ? row.errors.map((e) => `${e.field}: ${e.message}`).join("; ")
                                : ""}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {!isDone && !needsMissingResolution && (
          <DialogFooter className="shrink-0">
            <Button variant="outline" onClick={() => handleClose(false)}>
              Cancel
            </Button>
            <Button onClick={handleCommit} disabled={!canCommit || commit.isPending}>
              {commit.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Import {summary?.valid ?? 0} row{(summary?.valid ?? 0) === 1 ? "" : "s"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
