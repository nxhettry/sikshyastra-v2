"use client";

import { useCallback, useState } from "react";
import { AlertTriangle, FileSpreadsheet, FileText, Loader2, Printer, Table2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { GradesheetTemplate } from "@/lib/printing/templates/gradesheet/GradesheetTemplate";
import { tablePageRule } from "@/lib/printing/table-page";
import type { GradesheetData, GradesheetPaper, Orientation } from "@/lib/printing/types";
import { ORIENTATION_OPTIONS, OptionGroup } from "./OptionGroup";
import { PrintPortal, usePrintPortal } from "./PrintPortal";
import { ScaledPreview } from "./ScaledPreview";

const PAPERS: GradesheetPaper[] = ["A4", "A3"];

type ExportKind = "pdf" | "excel";

const PAPER_OPTIONS = PAPERS.map((p) => ({ value: p, label: p }));

function fitAdvice(subjectCount: number, orientation: Orientation, paper: GradesheetPaper) {
  const larger = [orientation === "portrait" && "Landscape", paper === "A4" && "A3"].filter(Boolean).join(" or ");
  return larger
    ? `${subjectCount} subjects don't fit this page at a readable size. Switch to ${larger} to print or download the PDF.`
    : `${subjectCount} subjects exceed even an A3 landscape page. The PDF will use a wider custom page so no column is cut.`;
}

export function GradesheetExportDialog({
  open,
  onOpenChange,
  data,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: GradesheetData;
}) {
  const [orientation, setOrientation] = useState<Orientation>("landscape");
  const [paper, setPaper] = useState<GradesheetPaper>("A4");
  const [fits, setFits] = useState(true);
  const [exporting, setExporting] = useState<ExportKind | null>(null);
  const { rootRef, requestPrint, isPreparing, active: printActive } = usePrintPortal(open);

  const runExport = useCallback(
    async (kind: ExportKind) => {
      setExporting(kind);
      try {
        const { exportGradesheetToExcel, exportGradesheetToPdf } = await import("@/lib/gradesheet-export");
        if (kind === "excel") {
          exportGradesheetToExcel(data);
        } else {
          await exportGradesheetToPdf(data, paper, orientation);
        }
      } catch (err) {
        console.error("Gradesheet export failed", err);
        toast.error(`Failed to export ${kind === "pdf" ? "PDF" : "Excel"}.`);
      } finally {
        setExporting(null);
      }
    },
    [data, paper, orientation],
  );

  const exportPdf = useCallback(() => runExport("pdf"), [runExport]);
  const exportExcel = useCallback(() => runExport("excel"), [runExport]);
  const pageRule = tablePageRule(paper, orientation);
  // A layout that can't fit is blocked while a larger page is still available, so words are never split.
  const blocked = !fits && !(orientation === "landscape" && paper === "A3");

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[92vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Table2 className="h-5 w-5" />
              Export Gradesheet · {data.classLabel}
            </DialogTitle>
          </DialogHeader>

          <div className="grid flex-1 grid-cols-1 gap-6 overflow-hidden lg:grid-cols-[240px_1fr]">
            <div className="space-y-5 overflow-y-auto pr-1">
              <OptionGroup label="Orientation" options={ORIENTATION_OPTIONS} value={orientation} onChange={setOrientation} />
              <OptionGroup label="Paper size" options={PAPER_OPTIONS} value={paper} onChange={setPaper} />
              <p className="text-xs text-muted-foreground">
                The table font shrinks automatically so every column fits the page. Rows that run past one page continue on
                the next page with the header repeated.
              </p>
              {!fits && (
                <div className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{fitAdvice(data.subjects.length, orientation, paper)}</span>
                </div>
              )}
            </div>

            <div className="overflow-auto rounded-md border bg-muted/40 p-6">
              <ScaledPreview>
                <GradesheetTemplate data={data} paper={paper} orientation={orientation} onFitChange={setFits} />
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

      <PrintPortal active={printActive} rootRef={rootRef} pageRule={pageRule}>
        <GradesheetTemplate data={data} paper={paper} orientation={orientation} />
      </PrintPortal>
    </>
  );
}
