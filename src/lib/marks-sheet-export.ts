import * as XLSX from "xlsx";
import type { MarksSheetData, Orientation } from "@/lib/printing/types";
import {
  MARKS_SHEET_HEADERS,
  MARKS_SHEET_NAME_COL,
  MARKS_SHEET_SIGNATURES,
  MARKS_SHEET_TOTAL_COL,
  isBelowPass,
  marksLimitsLine,
  marksSheetCells,
  marksSheetMetaItems,
  marksSheetSummaryItems,
} from "@/lib/printing/marks-sheet-format";
import {
  createFittedPdf,
  drawPdfHeader,
  drawPdfPageFooters,
  drawPdfSummary,
  ensurePdfSpace,
  fileSlug,
  layoutPdfSummary,
  loadLogoDataUrl,
  loadPdfLibs,
  pdfTableTheme,
  schoolAddress,
  schoolTitle,
  type JsPdfDoc,
} from "@/lib/pdf-table-export";

const fileBaseName = (d: MarksSheetData) =>
  `marks-${fileSlug(d.classLabel)}-${fileSlug(d.subjectLabel)}-${fileSlug(d.examTitle)}`;

// A non-breaking space keeps each label on the same line as its value when the line wraps.
const metaLine = (d: MarksSheetData) =>
  marksSheetMetaItems(d)
    .map(([label, value]) => `${label}:\u00A0${value}`)
    .join("   |   ");

const headerCells = (d: MarksSheetData, separator: string) => {
  const limits = marksLimitsLine(d);
  return MARKS_SHEET_HEADERS.map((h, i) => (i === MARKS_SHEET_TOTAL_COL && limits ? `${h}${separator}${limits}` : h));
};

// ── Excel ────────────────────────────────────────────────────────────────────

export function exportMarksSheetToExcel(d: MarksSheetData) {
  const header = headerCells(d, " · ");
  const body = d.rows.map((r) => {
    const cells: (string | number)[] = marksSheetCells(r);
    if (!r.isAbsent) {
      if (r.theory != null) cells[3] = r.theory;
      if (r.practical != null) cells[4] = r.practical;
      if (r.total != null) cells[5] = r.total;
    }
    return cells;
  });
  const titleRows: string[][] = [
    [schoolTitle(d.school)],
    [schoolAddress(d.school)],
    [`Marks Sheet — ${d.examTitle}`],
    [metaLine(d)],
    [],
  ];
  const aoa: (string | number)[][] = [...titleRows, header, ...body, [], ...marksSheetSummaryItems(d)];

  const sheet = XLSX.utils.aoa_to_sheet(aoa);
  const lastCol = header.length - 1;
  sheet["!merges"] = titleRows.slice(0, 4).map((_, r) => ({ s: { r, c: 0 }, e: { r, c: lastCol } }));
  sheet["!cols"] = header.map((_, c) => ({
    wch: Math.max(...[header, ...body].map((row) => String(row[c] ?? "").length)) + 2,
  }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Marks");
  XLSX.writeFile(workbook, `${fileBaseName(d)}.xlsx`);
}

// ── PDF ──────────────────────────────────────────────────────────────────────

const SIGNATURE_GAP_MM = 14;
const SIGNATURE_WIDTH_MM = 55;
const SIGNATURE_BLOCK_MM = SIGNATURE_GAP_MM + 5;

function drawSignatures(doc: JsPdfDoc, y: number, margin: number, pageWidth: number) {
  const lineY = y + SIGNATURE_GAP_MM;
  const slots = [margin, pageWidth - margin - SIGNATURE_WIDTH_MM];
  doc.setDrawColor(21, 42, 73);
  doc.setLineWidth(0.3);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(21, 42, 73);
  MARKS_SHEET_SIGNATURES.forEach((label, i) => {
    const x = slots[i];
    doc.line(x, lineY, x + SIGNATURE_WIDTH_MM, lineY);
    doc.text(label, x + SIGNATURE_WIDTH_MM / 2, lineY + 4, { align: "center" });
  });
}

export async function exportMarksSheetToPdf(d: MarksSheetData, orientation: Orientation) {
  const [{ JsPdfCtor, autoTable }, logo] = await Promise.all([loadPdfLibs(), loadLogoDataUrl(d.school.logoUrl)]);
  const head = headerCells(d, "\n");
  const body = d.rows.map(marksSheetCells);

  const { doc, page, fit, margin, available } = createFittedPdf(JsPdfCtor, {
    paper: "A4",
    orientation,
    head,
    body,
    wrapCol: MARKS_SHEET_NAME_COL,
  });

  const y = drawPdfHeader(doc, {
    school: d.school,
    logo,
    heading: `Marks Sheet — ${d.examTitle}`,
    meta: metaLine(d),
    margin,
    pageWidth: page.w,
  });

  const columnStyles: Record<number, Record<string, unknown>> = {};
  head.forEach((_, c) => {
    columnStyles[c] = { cellWidth: fit.widths[c], halign: c === MARKS_SHEET_NAME_COL ? "left" : "center" };
  });

  autoTable(doc, {
    ...pdfTableTheme(fit.fontSize, available),
    startY: y,
    head: [head],
    body,
    showHead: "everyPage",
    margin: { left: margin, right: margin, top: margin, bottom: margin + 4 },
    columnStyles,
    didParseCell: (hook: { section: string; row: { index: number }; column: { index: number }; cell: { styles: Record<string, unknown> } }) => {
      if (hook.section !== "body") return;
      if (hook.column.index === MARKS_SHEET_TOTAL_COL && isBelowPass(d.rows[hook.row.index], d.passMarks)) {
        hook.cell.styles.textColor = [185, 28, 28];
        hook.cell.styles.fontStyle = "bold";
      }
    },
  });

  // Summary and signatures stay together on one page.
  const summary = layoutPdfSummary(doc, marksSheetSummaryItems(d), available);
  const summaryY = ensurePdfSpace(doc, (doc.lastAutoTable?.finalY ?? y) + 6, summary.height + SIGNATURE_BLOCK_MM, page, margin);
  drawSignatures(doc, drawPdfSummary(doc, summary, summaryY, margin), margin, page.w);
  drawPdfPageFooters(doc, `${d.classLabel} · ${d.subjectLabel} · ${d.examTitle}`, page, margin);

  doc.save(`${fileBaseName(d)}.pdf`);
}
