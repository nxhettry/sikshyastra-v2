"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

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
import { useDepartments } from "@/hooks/useDepartments";
import { useTeacherBulkUpload } from "@/hooks/useTeacherBulkUpload";
import { ApiClientError } from "@/lib/api/client";
import {
  downloadTeacherCredentialsWorkbook,
  downloadTeacherTemplate,
  parseTeacherWorkbook,
  type ParsedTeacherRow,
  type TeacherTemplateReferenceData,
} from "@/lib/teacher-bulk/template";
import type {
  TeacherBulkCommitResponse,
  TeacherBulkUploadRow,
  TeacherBulkValidateResponse,
} from "@/app/admin/user/api";

interface TeacherBulkUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TeacherBulkUploadDialog({ open, onOpenChange }: TeacherBulkUploadDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedTeacherRow[]>([]);
  const [validation, setValidation] = useState<TeacherBulkValidateResponse | null>(null);
  const [showOnlyErrors, setShowOnlyErrors] = useState(false);
  const [commitResult, setCommitResult] = useState<TeacherBulkCommitResponse | null>(null);

  const { data: departmentsData } = useDepartments(undefined, { enabled: open });

  const { validate, commit } = useTeacherBulkUpload();

  const referenceData = useMemo<TeacherTemplateReferenceData>(() => {
    const departments = (departmentsData ?? []) as Array<{ name: string }>;
    return {
      departments: departments.map((d) => d.name),
    };
  }, [departmentsData]);

  const resetState = useCallback(() => {
    setFileName(null);
    setParsedRows([]);
    setValidation(null);
    setShowOnlyErrors(false);
    setCommitResult(null);
    validate.reset();
    commit.reset();
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [validate, commit]);

  const revalidate = useCallback(
    async (rows: ParsedTeacherRow[]) => {
      const result = await validate.mutateAsync({
        rows: rows as TeacherBulkUploadRow[],
      });
      setValidation(result);
      setShowOnlyErrors(result.summary.invalid > 0);
    },
    [validate],
  );

  const handleClose = useCallback(
    (next: boolean) => {
      if (!next) resetState();
      onOpenChange(next);
    },
    [onOpenChange, resetState],
  );

  const handleDownload = useCallback(() => {
    downloadTeacherTemplate(referenceData);
  }, [referenceData]);

  const handleFile = useCallback(
    async (file: File) => {
      setCommitResult(null);
      try {
        const rows = await parseTeacherWorkbook(file);
        if (rows.length === 0) {
          toast.error("No teacher rows found in the uploaded file.");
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
    [revalidate],
  );

  const onFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) void handleFile(file);
    },
    [handleFile],
  );

  const handleCommit = useCallback(async () => {
    try {
      const result = await commit.mutateAsync({
        rows: parsedRows as TeacherBulkUploadRow[],
      });
      setCommitResult(result);
      toast.success(`${result.created} teacher${result.created === 1 ? "" : "s"} imported successfully`);
    } catch (error) {
      const message =
        error instanceof ApiClientError || error instanceof Error
          ? error.message
          : "Failed to import the teachers";
      toast.error(message);
    }
  }, [commit, parsedRows]);

  const summary = validation?.summary;
  const visibleRows = useMemo(() => {
    if (!validation) return [];
    return showOnlyErrors ? validation.rows.filter((r) => !r.valid) : validation.rows;
  }, [validation, showOnlyErrors]);

  const canCommit = Boolean(summary && summary.total > 0 && summary.invalid === 0);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[90vh] overflow-hidden sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-sky-600" />
            Bulk Upload Teachers
          </DialogTitle>
          <DialogDescription>
            Download the template, fill in one teacher/staff per row, then upload it for validation
            before importing.
          </DialogDescription>
        </DialogHeader>

        {commitResult ? (
          <div className="space-y-4 py-2">
            <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
              <div>
                <p className="font-medium text-emerald-800">
                  {commitResult.created} teacher{commitResult.created === 1 ? "" : "s"} imported
                </p>
                <p className="text-sm text-emerald-700">
                  Download the login credentials below — this is the only time the generated passwords are shown.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => downloadTeacherCredentialsWorkbook(commitResult.credentials)}>
                <Download className="h-4 w-4" />
                Download credentials
              </Button>
              <Button variant="outline" onClick={resetState}>
                Upload another file
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-2">
            <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-800">Step 1 — Get the template</p>
                <p className="text-xs text-slate-500">
                  Includes a Reference sheet with valid roles and departments.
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
                  disabled={validate.isPending}
                >
                  {validate.isPending ? (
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
                  {summary.invalid > 0 && (
                    <Badge variant="destructive">Errors: {summary.invalid}</Badge>
                  )}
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
                        <th className="px-3 py-2">Name</th>
                        <th className="px-3 py-2">Role</th>
                        <th className="px-3 py-2">Department</th>
                        <th className="px-3 py-2">Phone</th>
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
                          <td className="px-3 py-2 font-medium text-slate-800">
                            {row.preview.fullname || <span className="text-slate-400">—</span>}
                          </td>
                          <td className="px-3 py-2 text-slate-600">{row.preview.role || "—"}</td>
                          <td className="px-3 py-2 text-slate-600">{row.preview.departmentName || "—"}</td>
                          <td className="px-3 py-2 text-slate-600">{row.preview.phone || "—"}</td>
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

        {!commitResult && (
          <DialogFooter>
            <Button variant="outline" onClick={() => handleClose(false)}>
              Cancel
            </Button>
            <Button onClick={handleCommit} disabled={!canCommit || commit.isPending}>
              {commit.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Import {summary?.valid ?? 0} teacher{(summary?.valid ?? 0) === 1 ? "" : "s"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
