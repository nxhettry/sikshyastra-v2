"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Loader2, Printer, Save } from "lucide-react";
import { cn } from "@/lib/utils";
import { printTemplates } from "@/lib/printing/registry";
import { PRINT_PARTS_BY_KIND, PRINT_PART_LABELS, isPartShown } from "@/lib/printing/options";
import { PrintPortal, usePrintPortal } from "./PrintPortal";
import { ScaledPreview } from "./ScaledPreview";
import type {
  AdmitCardBatchData,
  AdmitCardData,
  ClassRoutineData,
  ExamRoutineData,
  FeeBillData,
  ReportCardBatchData,
  ReportCardData,
  Orientation,
  PaperSize,
  PrintKind,
  PrintOptions,
  PrintPartKey,
  Variant,
} from "@/lib/printing/types";
import { usePrintPreference, useSetPrintPreference } from "@/hooks/usePrintPreference";

export type PrintDataForKind = {
  feeBill: FeeBillData;
  classRoutine: ClassRoutineData;
  examRoutine: ExamRoutineData;
  admitCard: AdmitCardData;
  admitCardBatch: AdmitCardBatchData;
  reportCard: ReportCardData;
  reportCardBatch: ReportCardBatchData;
};

// Class/Exam Routine are wide grids and read best in landscape; Fee Bill and
// Admit Card are short, itemized documents that read best in portrait.
const DEFAULT_ORIENTATION: Record<PrintKind, Orientation> = {
  feeBill: "portrait",
  classRoutine: "landscape",
  examRoutine: "landscape",
  admitCard: "portrait",
  admitCardBatch: "portrait",
  reportCard: "portrait",
  reportCardBatch: "portrait",
};

const VARIANTS: { value: Variant; label: string }[] = [
  { value: "modern", label: "Modern" },
  { value: "classic", label: "Classic" },
  { value: "minimal", label: "Minimal" },
  { value: "compact", label: "Compact" },
  { value: "premium", label: "Premium" },
];

const DOC_TITLES: Record<PrintKind, string> = {
  feeBill: "Fee Bill",
  classRoutine: "Class Routine",
  examRoutine: "Exam Routine",
  admitCard: "Admit Card",
  admitCardBatch: "Admit Cards",
  reportCard: "Report Card",
  reportCardBatch: "Report Cards",
};

export function PrintPreviewDialog<K extends PrintKind>({
  open,
  onOpenChange,
  kind,
  data,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: K;
  data: PrintDataForKind[K];
}) {
  const { data: savedPreference } = usePrintPreference(kind, open);
  const setPreference = useSetPrintPreference(kind);

  const [variant, setVariant] = useState<Variant>("modern");
  const [paperSize, setPaperSize] = useState<PaperSize>("A4");
  const [options, setOptions] = useState<PrintOptions>({});
  const { rootRef, requestPrint, isPreparing, active: printActive } = usePrintPortal(open);

  // Reset to the saved default every time the dialog is opened — a one-off
  // template swap made during a previous print never lingers into the next.
  useEffect(() => {
    if (!open) return;
    setVariant(savedPreference?.variant ?? "modern");
    setPaperSize(savedPreference?.paperSize ?? "A4");
    setOptions(savedPreference?.options ?? {});
  }, [open, savedPreference]);

  const togglePart = useCallback((part: PrintPartKey, shown: boolean) => {
    setOptions((prev) => ({ ...prev, [part]: shown }));
  }, []);

  const orientation = DEFAULT_ORIENTATION[kind];
  const TemplateComponent = useMemo(
    () => printTemplates[kind][variant] as React.ComponentType<{
      data: PrintDataForKind[K];
      paperSize?: PaperSize;
      orientation?: Orientation;
      options?: PrintOptions;
    }>,
    [kind, variant]
  );

  const handleSaveAsDefault = () => {
    setPreference.mutate(
      { variant, paperSize, options },
      {
        onSuccess: () => toast.success("Saved as this school's default template"),
        onError: () => toast.error("Failed to save default template"),
      }
    );
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[92vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Printer className="h-5 w-5" />
              Print {DOC_TITLES[kind]}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 overflow-hidden flex-1">
            <div className="space-y-5 overflow-y-auto pr-1">
              <div className="space-y-2">
                <Label>Template</Label>
                <div className="grid grid-cols-1 gap-2">
                  {VARIANTS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setVariant(option.value)}
                      className={cn(
                        "text-left rounded-md border px-3 py-2 text-sm transition-colors",
                        variant === option.value
                          ? "border-primary bg-primary/5 font-medium"
                          : "border-border hover:bg-muted"
                      )}
                    >
                      {option.label}
                      {option.value === "modern" && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          (default)
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Paper size</Label>
                <div className="flex gap-2">
                  {(["A4", "A5"] as PaperSize[]).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setPaperSize(size)}
                      className={cn(
                        "flex-1 rounded-md border px-3 py-2 text-sm transition-colors",
                        paperSize === size
                          ? "border-primary bg-primary/5 font-medium"
                          : "border-border hover:bg-muted"
                      )}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Show on print</Label>
                <div className="space-y-2">
                  {PRINT_PARTS_BY_KIND[kind].map((part) => (
                    <label key={part} className="flex items-center gap-2 text-sm cursor-pointer">
                      <Checkbox
                        checked={isPartShown(options, part)}
                        onCheckedChange={(checked) => togglePart(part, checked === true)}
                      />
                      {PRINT_PART_LABELS[part]}
                    </label>
                  ))}
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="w-full gap-2"
                onClick={handleSaveAsDefault}
                disabled={setPreference.isPending}
              >
                <Save className="h-4 w-4" />
                Save as school default
              </Button>
            </div>

            <div className="overflow-auto rounded-md border bg-muted/40 p-6">
              <ScaledPreview maxScale={0.8}>
                <TemplateComponent data={data} paperSize={paperSize} orientation={orientation} options={options} />
              </ScaledPreview>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t shrink-0">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={requestPrint} disabled={isPreparing} className="gap-2">
              {isPreparing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
              Print
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PrintPortal active={printActive} rootRef={rootRef} pageRule={`size: ${paperSize} ${orientation}; margin: 0`}>
        <TemplateComponent data={data} paperSize={paperSize} orientation={orientation} options={options} />
      </PrintPortal>
    </>
  );
}
