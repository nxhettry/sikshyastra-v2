"use client";

import { memo, useCallback, useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSchoolProfile } from "@/hooks/useSchoolProfile";
import { mapSchoolProfileToBrand } from "@/lib/printing/mappers/report-card";
import { downloadTableCsv, type ReportTable } from "@/lib/report-table-export";

interface ExportButtonsProps {
  /** Built lazily so the table is only assembled when the user exports. */
  buildTable: () => ReportTable;
  disabled?: boolean;
}

export const ExportButtons = memo(function ExportButtons({ buildTable, disabled }: ExportButtonsProps) {
  const { data: schoolProfile } = useSchoolProfile();
  const [exportingPdf, setExportingPdf] = useState(false);

  const handleCsv = useCallback(() => downloadTableCsv(buildTable()), [buildTable]);

  const handlePdf = useCallback(async () => {
    setExportingPdf(true);
    try {
      const { exportTablePdf } = await import("@/lib/report-table-export");
      const school = mapSchoolProfileToBrand(
        schoolProfile as Parameters<typeof mapSchoolProfileToBrand>[0]
      );
      await exportTablePdf(buildTable(), school);
    } catch (error) {
      toast.error("Failed to export PDF", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setExportingPdf(false);
    }
  }, [buildTable, schoolProfile]);

  return (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={handleCsv} disabled={disabled} className="gap-1.5 h-8 text-xs">
        <Download className="h-3.5 w-3.5" /> CSV
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={handlePdf}
        disabled={disabled || exportingPdf}
        className="gap-1.5 h-8 text-xs"
      >
        {exportingPdf ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
        PDF
      </Button>
    </div>
  );
});
