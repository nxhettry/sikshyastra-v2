"use client";

import type { ReactNode } from "react";
import type { ReportTable } from "@/lib/report-table-export";
import { DataTable, type DataColumn } from "./DataTable";
import { ExportButtons } from "./ExportButtons";

interface ReportTableSectionProps<T> {
  caption: ReactNode;
  buildTable: () => ReportTable;
  columns: DataColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyText: string;
  initialSort?: { key: string; desc: boolean };
  maxHeightClass?: string;
}

/** Caption, CSV/PDF export and a sortable table: the layout every report table shares. */
export function ReportTableSection<T>({ caption, buildTable, ...table }: ReportTableSectionProps<T>) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-gray-500 dark:text-gray-400">{caption}</div>
        <ExportButtons buildTable={buildTable} disabled={table.rows.length === 0} />
      </div>
      <DataTable {...table} />
    </div>
  );
}
