import * as XLSX from "xlsx";
import type { GradesheetData, GradesheetPaper, Orientation } from "@/lib/printing/types";
import {
  GRADESHEET_LEAD_HEADERS,
  GRADESHEET_TAIL_HEADERS,
  formatAverage,
  formatMark,
  gradesheetLeadCells,
  gradesheetSummaryItems,
  gradesheetTailCells,
  subjectHeaderLines,
} from "@/lib/printing/gradesheet-format";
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
} from "@/lib/pdf-table-export";

const fileBaseName = (d: GradesheetData) => `gradesheet-${fileSlug(d.classLabel)}-${fileSlug(d.examTitle)}`;

const metaLine = (d: GradesheetData) =>
  [
    `Class: ${d.classLabel}`,
    `Academic Year: ${d.academicYear}`,
    d.examPeriod ? `Exam Period: ${d.examPeriod}` : null,
    `Generated: ${d.generatedOn}`,
  ]
    .filter(Boolean)
    .join("   |   ");

// ── Excel ────────────────────────────────────────────────────────────────────

export function exportGradesheetToExcel(d: GradesheetData) {
  const header = [
    ...GRADESHEET_LEAD_HEADERS,
    ...d.subjects.map((s) => subjectHeaderLines(s).join(" · ")),
    "Total Obtained",
    "Full Marks",
    "Percentage",
    "GPA",
    "Grade",
    "Result",
  ];
  const body = d.rows.map((r) => [
    r.rank ?? "—",
    r.roll,
    r.name,
    ...r.marks.map((m) => m ?? "—"),
    r.totalObtained,
    r.totalFull,
    r.percentage ?? "—",
    Number(r.gpa.toFixed(2)),
    r.grade || "—",
    r.result,
  ]);
  const averageRow = [
    "Subject average",
    "",
    "",
    ...d.summary.subjectAverages.map((a) => a ?? "—"),
    d.summary.averageTotal ?? "—",
    "",
    d.summary.averagePercentage ?? "—",
  ];

  const titleRows: (string | number)[][] = [
    [schoolTitle(d.school)],
    [schoolAddress(d.school)],
    [`Gradesheet — ${d.examTitle}`],
    [metaLine(d)],
    [],
  ];
  const aoa: (string | number)[][] = [
    ...titleRows,
    header,
    ...body,
    averageRow,
    [],
    ...gradesheetSummaryItems(d),
  ];

  const sheet = XLSX.utils.aoa_to_sheet(aoa);
  const lastCol = header.length - 1;
  sheet["!merges"] = titleRows.slice(0, 4).map((_, r) => ({ s: { r, c: 0 }, e: { r, c: lastCol } }));
  sheet["!cols"] = header.map((_, c) => ({
    wch: Math.max(...[header, ...body, averageRow].map((row) => String(row[c] ?? "").length)) + 2,
  }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Gradesheet");
  XLSX.writeFile(workbook, `${fileBaseName(d)}.xlsx`);
}

// ── PDF ──────────────────────────────────────────────────────────────────────

export async function exportGradesheetToPdf(d: GradesheetData, paper: GradesheetPaper, orientation: Orientation) {
  const [{ JsPdfCtor, autoTable }, logo] = await Promise.all([loadPdfLibs(), loadLogoDataUrl(d.school.logoUrl)]);

  const head = [
    ...GRADESHEET_LEAD_HEADERS,
    ...d.subjects.map((s) => subjectHeaderLines(s).join("\n")),
    ...GRADESHEET_TAIL_HEADERS,
  ];
  const body = d.rows.map((r) => [...gradesheetLeadCells(r), ...r.marks.map(formatMark), ...gradesheetTailCells(r)]);
  const footValues = [
    ...d.summary.subjectAverages.map(formatAverage),
    formatAverage(d.summary.averageTotal),
    d.summary.averagePercentage != null ? `${d.summary.averagePercentage}%` : "—",
    "",
    "",
    "",
  ];
  const leadBlank = GRADESHEET_LEAD_HEADERS.map(() => "");
  const nameCol = GRADESHEET_LEAD_HEADERS.indexOf("Student Name");

  const { doc, page, fit, margin, available } = createFittedPdf(JsPdfCtor, {
    paper,
    orientation,
    head,
    body: [...body, [...leadBlank, ...footValues]],
    wrapCol: nameCol,
  });

  const y = drawPdfHeader(doc, {
    school: d.school,
    logo,
    heading: `Gradesheet — ${d.examTitle}`,
    meta: metaLine(d),
    margin,
    pageWidth: page.w,
  });

  const foot = [{ content: "Subject average", colSpan: GRADESHEET_LEAD_HEADERS.length, styles: { halign: "left" } }, ...footValues];
  const columnStyles: Record<number, Record<string, unknown>> = {};
  head.forEach((_, c) => {
    columnStyles[c] = { cellWidth: fit.widths[c], halign: c === nameCol ? "left" : "center" };
  });

  autoTable(doc, {
    ...pdfTableTheme(fit.fontSize, available),
    startY: y,
    head: [head],
    body,
    foot: [foot],
    showHead: "everyPage",
    showFoot: "lastPage",
    margin: { left: margin, right: margin, top: margin, bottom: margin + 4 },
    columnStyles,
    didParseCell: (hook: { section: string; column: { index: number }; cell: { raw: unknown; styles: Record<string, unknown> } }) => {
      if (hook.section === "body" && hook.column.index === head.length - 1 && hook.cell.raw === "Fail") {
        hook.cell.styles.textColor = [185, 28, 28];
        hook.cell.styles.fontStyle = "bold";
      }
    },
  });

  const summary = layoutPdfSummary(doc, gradesheetSummaryItems(d), available);
  const summaryY = ensurePdfSpace(doc, (doc.lastAutoTable?.finalY ?? y) + 6, summary.height, page, margin);
  drawPdfSummary(doc, summary, summaryY, margin);
  drawPdfPageFooters(doc, `${d.classLabel} · ${d.examTitle}`, page, margin);

  doc.save(`${fileBaseName(d)}.pdf`);
  return { fits: fit.fits };
}
