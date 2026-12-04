"use client";

import { useCallback, useState } from "react";
import { AlertTriangle, FileSpreadsheet, FileText, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MarksSheetTemplate } from "@/lib/printing/templates/marks-sheet/MarksSheetTemplate";
import { tablePageRule } from "@/lib/printing/table-page";
import type { MarksSheetData, Orientation } from "@/lib/printing/types";
import { ORIENTATION_OPTIONS, OptionGroup } from "./OptionGroup";
import { PrintPortal, usePrintPortal } from "./PrintPortal";
import { ScaledPreview } from "./ScaledPreview";

type ExportKind = "pdf" | "excel";

export function MarksSheetExportDialog({
  open,
  onOpenChange,
  data,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: MarksSheetData;
}) {
  const [orientation, setOrientation] = useState<Orientation>("portrait");
  const [fits, setFits] = useState(true);
  const [exporting, setExporting] = useState<ExportKind | null>(null);
  const { rootRef, requestPrint, isPreparing, active: printActive } = usePrintPortal(open);

  const runExport = useCallback(
    async (kind: ExportKind) => {
      setExporting(kind);
      try {
        const { exportMarksSheetToExcel, exportMarksSheetToPdf } = await import("@/lib/marks-sheet-export");
        if (kind === "excel") exportMarksSheetToExcel(data);
        else await exportMarksSheetToPdf(data, orientation);
      } catch (err) {
        console.error("Marks sheet export failed", err);
        toast.error(`Failed to export ${kind === "pdf" ? "PDF" : "Excel"}.`);
      } finally {
        setExporting(null);
      }
    },
    [data, orientation],
  );

  const exportPdf = useCallback(() => runExport("pdf"), [runExport]);
  const exportExcel = useCallback(() => runExport("excel"), [runExport]);
  // Portrait that can't fit is blocked so a word is never split; landscape is the widest A4 option.
  const blocked = !fits && orientation === "portrait";

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl max-h-[92vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Printer className="h-5 w-5" />
              Print Marks · {data.classLabel} · {data.subjectLabel}
            </DialogTitle>
          </DialogHeader>

          <div className="grid flex-1 grid-cols-1 gap-6 overflow-hidden lg:grid-cols-[220px_1fr]">
            <div className="space-y-5 overflow-y-auto pr-1">
              <OptionGroup label="Orientation" options={ORIENTATION_OPTIONS} value={orientation} onChange={setOrientation} />
              <p className="text-xs text-muted-foreground">
                A4 paper. The table font shrinks automatically so every column fits the page. Long lists continue on the
                next page with the header repeated.
              </p>
              {!fits && (
                <div className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    {blocked
                      ? "The table doesn't fit portrait at a readable size. Switch to Landscape to print or download the PDF."
                      : "The table is wider than an A4 landscape page. The PDF will use a wider custom page so no column is cut."}
                  </span>
                </div>
              )}
            </div>

            <div className="overflow-auto rounded-md border bg-muted/40 p-6">
              <ScaledPreview>
                <MarksSheetTemplate data={data} orientation={orientation} onFitChange={setFits} />
              </ScaledPreview>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button variant="outline" onClick={exportExcel} disabled={exporting !== null} className="gap-2">
              {exporting === "excel" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
              Excel
            </Button>
            <Button variant="outline" onClick={exportPdf} disabled={exporting !== null || blocked} className="gap-2">
              {exporting === "pdf" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              Download PDF
            </Button>
            <Button onClick={requestPrint} disabled={isPreparing || blocked} className="gap-2">
              {isPreparing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
              Print
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PrintPortal active={printActive} rootRef={rootRef} pageRule={tablePageRule("A4", orientation)}>
        <MarksSheetTemplate data={data} orientation={orientation} />
      </PrintPortal>
    </>
  );
}
