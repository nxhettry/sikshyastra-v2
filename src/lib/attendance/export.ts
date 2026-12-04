import * as XLSX from "xlsx";
import { type CalendarSystem, formatDayInline, todayKey } from "@/lib/calendar";
import { ATTENDANCE_CODE_LEGEND, type AttendanceMatrix, type AttendanceMatrixRow } from "./group";

export interface ExportMatrixMeta {
  system: CalendarSystem;
  schoolName: string;
  reportTitle: string;
  scopeLabel: string;
  /** "Mangsir 2083 (Nov 17, 2026 – Dec 15, 2026)". */
  periodLabel: string;
  detailColumnLabel: string;
  fileNamePrefix: string;
}

const SUMMARY_HEADERS = ["Present", "Absent", "Leave", "Needs Review", "Working Days", "Attendance %"];
const SUMMARY_HEADERS_SHORT = ["P", "A", "Lv", "NR", "WD", "%"];

const summaryCells = (row: AttendanceMatrixRow) => [
  row.present,
  row.absent,
  row.leave,
  row.needsReview,
  row.workingDays,
  `${row.percentage}%`,
];

const bodyRows = (matrix: AttendanceMatrix) =>
  matrix.rows.map((row, index) => [index + 1, row.name, row.detail, ...row.codes, ...summaryCells(row)]);

const generatedLabel = (system: CalendarSystem) => {
  const time = new Date().toLocaleTimeString("en-US", {
    timeZone: "Asia/Kathmandu",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `Generated: ${formatDayInline(system, todayKey())}, ${time}`;
};

const A3_LANDSCAPE_HEIGHT_MM = 297;

const fileName = (meta: ExportMatrixMeta, extension: string) => {
  const slug = meta.fileNamePrefix.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${slug || "attendance"}.${extension}`;
};

export function exportAttendanceMatrixToExcel(matrix: AttendanceMatrix, meta: ExportMatrixMeta) {
  const totalCols = 3 + matrix.dayLabels.length + SUMMARY_HEADERS.length;
  const header = ["S.N.", "Name", meta.detailColumnLabel, ...matrix.dayLabels, ...SUMMARY_HEADERS];

  const aoa: (string | number)[][] = [
    [meta.schoolName],
    [meta.reportTitle],
    [`${meta.scopeLabel}  |  ${meta.periodLabel}`],
    [generatedLabel(meta.system)],
    [],
    header,
    ...bodyRows(matrix),
  ];
  const legendRowIndex = aoa.length + 1;
  aoa.push([], [ATTENDANCE_CODE_LEGEND]);

  const sheet = XLSX.utils.aoa_to_sheet(aoa);
  const fullWidth = (row: number) => ({ s: { r: row, c: 0 }, e: { r: row, c: totalCols - 1 } });
  sheet["!merges"] = [fullWidth(0), fullWidth(1), fullWidth(2), fullWidth(3), fullWidth(legendRowIndex)];
  sheet["!cols"] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 12 },
    ...matrix.dayLabels.map(() => ({ wch: 4 })),
    { wch: 9 },
    { wch: 8 },
    { wch: 7 },
    { wch: 9 },
    { wch: 11 },
    { wch: 10 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Attendance");
  XLSX.writeFile(workbook, fileName(meta, "xlsx"));
}

export async function exportAttendanceMatrixToPdf(matrix: AttendanceMatrix, meta: ExportMatrixMeta) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a3" });

  doc.setFontSize(14);
  doc.text(meta.schoolName, 14, 12);
  doc.setFontSize(11);
  doc.text(meta.reportTitle, 14, 19);
  doc.setFontSize(9);
  doc.text(`${meta.scopeLabel}  |  ${meta.periodLabel}`, 14, 25);
  doc.text(generatedLabel(meta.system), 14, 30);

  autoTable(doc, {
    startY: 35,
    head: [["S.N.", "Name", meta.detailColumnLabel, ...matrix.dayLabels, ...SUMMARY_HEADERS_SHORT]],
    body: bodyRows(matrix),
    theme: "grid",
    styles: { fontSize: 6, cellPadding: 1, halign: "center" },
    headStyles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: "bold" },
    columnStyles: { 1: { halign: "left", cellWidth: 32 }, 2: { halign: "left" } },
    margin: { bottom: 12 },
    didDrawPage: () => {
      doc.setFontSize(7);
      doc.text(ATTENDANCE_CODE_LEGEND, 14, A3_LANDSCAPE_HEIGHT_MM - 6);
    },
  });

  doc.save(fileName(meta, "pdf"));
}
