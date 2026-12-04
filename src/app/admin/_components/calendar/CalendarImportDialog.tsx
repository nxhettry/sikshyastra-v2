"use client";

import { useCallback, useMemo, useState, type ChangeEvent } from "react";
import { AlertCircle, CheckCircle2, Download, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useImportCalendarEvents } from "@/hooks/useCalendarEvents";
import type { ClassOption } from "@/hooks/useSelectOptions";
import { downloadBulkTemplate, parseBulkWorkbook } from "@/lib/bulk-upload/workbook";
import {
  CALENDAR_IMPORT_COLUMNS,
  CALENDAR_IMPORT_SHEET,
  type ParsedCalendarRow,
  calendarTemplateConfig,
  validateCalendarRows,
} from "@/lib/calendar-import";

interface CalendarImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classOptions: ClassOption[];
}

export function CalendarImportDialog({ open, onOpenChange, classOptions }: CalendarImportDialogProps) {
  const importEvents = useImportCalendarEvents();
  const [rows, setRows] = useState<ParsedCalendarRow[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [isReading, setIsReading] = useState(false);

  const classIdByLabel = useMemo(
    () => new Map(classOptions.map((option) => [option.label.toLowerCase(), option.id])),
    [classOptions],
  );
  const validEvents = useMemo(() => (rows ?? []).flatMap((row) => (row.event ? [row.event] : [])), [rows]);
  const invalidCount = (rows?.length ?? 0) - validEvents.length;

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) {
        setRows(null);
        setFileName("");
      }
      onOpenChange(next);
    },
    [onOpenChange],
  );

  const handleTemplate = useCallback(
    () => downloadBulkTemplate(calendarTemplateConfig(classOptions.map((option) => option.label))),
    [classOptions],
  );

  const handleFile = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      setIsReading(true);
      try {
        const parsed = await parseBulkWorkbook(file, CALENDAR_IMPORT_COLUMNS, CALENDAR_IMPORT_SHEET);
        setRows(validateCalendarRows(parsed, classIdByLabel));
        setFileName(file.name);
      } catch {
        toast.error("Could not read that file", { description: "Upload the .xlsx template or a .csv file." });
      } finally {
        setIsReading(false);
      }
    },
    [classIdByLabel],
  );

  const { mutate: runImport, isPending } = importEvents;
  const handleImport = useCallback(
    () => runImport(validEvents, { onSuccess: () => handleOpenChange(false) }),
    [runImport, validEvents, handleOpenChange],
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import holidays & events</DialogTitle>
          <DialogDescription>
            Fill in the template (one row per holiday or event) and upload it. Rows with problems are skipped.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={handleTemplate} className="gap-2">
            <Download className="h-4 w-4" /> Download template
          </Button>
          <Button variant="outline" asChild className="gap-2">
            <label className="cursor-pointer">
              {isReading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {fileName || "Choose .xlsx or .csv"}
              <input type="file" accept=".xlsx,.xls,.csv" className="sr-only" onChange={handleFile} />
            </label>
          </Button>
        </div>

        {rows && (
          <div className="space-y-2">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {validEvents.length} ready to import
              {invalidCount > 0 && <span className="text-red-600"> · {invalidCount} with problems</span>}
            </p>
            <div className="max-h-72 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800">
                  <tr className="text-left text-xs text-gray-500">
                    <th className="px-3 py-2 font-medium">Row</th>
                    <th className="px-3 py-2 font-medium">Title</th>
                    <th className="px-3 py-2 font-medium">Dates</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.line} className="border-t border-gray-100 dark:border-gray-800 align-top">
                      <td className="px-3 py-2 tabular-nums text-gray-500">{row.line}</td>
                      <td className="px-3 py-2">{row.title}</td>
                      <td className="px-3 py-2 whitespace-nowrap tabular-nums">
                        {row.event ? `${row.event.startDate} → ${row.event.endDate}` : "—"}
                      </td>
                      <td className="px-3 py-2">
                        {row.event ? (
                          <span className="inline-flex items-center gap-1 text-[#0a8a1d] dark:text-[#0aac23]">
                            <CheckCircle2 className="h-4 w-4" /> Ready
                          </span>
                        ) : (
                          <span className="inline-flex items-start gap-1 text-red-600">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {row.errors.join("; ")}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleImport} disabled={validEvents.length === 0 || isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Import {validEvents.length || ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
