import type { Orientation, SchoolBrand } from "@/lib/printing/types";
import {
  createFittedPdf,
  drawPdfHeader,
  drawPdfPageFooters,
  fileSlug,
  loadLogoDataUrl,
  loadPdfLibs,
  pdfTableTheme,
} from "@/lib/pdf-table-export";

export interface ReportTable {
  heading: string;
  /** One line under the heading, e.g. the date range and active filters. */
  meta: string;
  head: string[];
  body: (string | number)[][];
}

const toCells = (body: (string | number)[][]) => body.map((row) => row.map((cell) => String(cell)));

export function downloadTableCsv(table: ReportTable) {
  const rows = [table.head, ...toCells(table.body)];
  const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileSlug(table.heading)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function exportTablePdf(
  table: ReportTable,
  school: SchoolBrand,
  options: { orientation?: Orientation; wrapCol?: number } = {}
) {
  const [{ JsPdfCtor, autoTable }, logo] = await Promise.all([loadPdfLibs(), loadLogoDataUrl(school.logoUrl)]);
  const body = toCells(table.body);

  const { doc, page, fit, margin, available } = createFittedPdf(JsPdfCtor, {
    paper: "A4",
    orientation: options.orientation ?? "landscape",
    head: table.head,
    body,
    wrapCol: options.wrapCol ?? 0,
  });

  const y = drawPdfHeader(doc, {
    school,
    logo,
    heading: table.heading,
    meta: table.meta,
    margin,
    pageWidth: page.w,
  });

  autoTable(doc, {
    ...pdfTableTheme(fit.fontSize, available),
    startY: y,
    head: [table.head],
    body,
    showHead: "everyPage",
    margin: { left: margin, right: margin, top: margin, bottom: margin + 4 },
    columnStyles: Object.fromEntries(table.head.map((_, c) => [c, { cellWidth: fit.widths[c] }])),
  });

  drawPdfPageFooters(doc, table.heading, page, margin);
  doc.save(`${fileSlug(table.heading)}.pdf`);
}
