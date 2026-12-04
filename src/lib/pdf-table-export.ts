import type { Orientation, SchoolBrand, TablePaper } from "@/lib/printing/types";
import { TABLE_PAGE_MARGIN_MM, tablePageSize } from "@/lib/printing/table-page";

/** Shared jsPDF plumbing for table documents: library loading, school header, column fitting, footers. */

export const fileSlug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "document";

export const schoolTitle = (school: SchoolBrand) =>
  [school.schoolNamePrefix?.trim(), school.schoolName].filter(Boolean).join(" ");

export const schoolAddress = (school: SchoolBrand) =>
  [[school.address, school.city].filter(Boolean).join(", "), [school.phone, school.email].filter(Boolean).join(" · ")]
    .filter(Boolean)
    .join("  |  ");

const PDF_FONT_MAX = 9;
const PDF_FONT_MIN = 5.5;
/** Below this size a one-line cell is no longer worth more than a slightly larger, word-wrapped one. */
const PDF_FONT_READABLE = 6.5;
const PDF_FONT_STEP = 0.25;
export const PDF_CELL_PAD = 1.2;
const PDF_WIDTH_SLACK = 0.6;
const LOGO_SIZE_MM = 16;
const LOGO_TIMEOUT_MS = 4000;

export type JsPdfDoc = {
  setFont: (name: string, style: string) => void;
  setFontSize: (size: number) => void;
  setTextColor: (...rgb: number[]) => void;
  setDrawColor: (...rgb: number[]) => void;
  setLineWidth: (width: number) => void;
  line: (x1: number, y1: number, x2: number, y2: number) => void;
  getTextWidth: (text: string) => number;
  text: (text: string | string[], x: number, y: number, opts?: { align?: string }) => void;
  splitTextToSize: (text: string, width: number) => string[];
  addImage: (data: string, format: string, x: number, y: number, w: number, h: number) => void;
  addPage: () => void;
  setPage: (n: number) => void;
  getNumberOfPages: () => number;
  save: (name: string) => void;
  lastAutoTable?: { finalY: number };
};

type JsPdfCtor = new (opts: { orientation: Orientation; unit: "mm"; format: string | [number, number] }) => JsPdfDoc;
export type AutoTable = (doc: JsPdfDoc, opts: Record<string, unknown>) => void;

export async function loadPdfLibs() {
  const [jsPdfModule, autoTableModule] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const ctor =
    (jsPdfModule as unknown as { jsPDF?: unknown }).jsPDF || (jsPdfModule as unknown as { default?: unknown }).default;
  const autoTable =
    (autoTableModule as unknown as { autoTable?: unknown }).autoTable ||
    (autoTableModule as unknown as { default?: unknown }).default;
  if (!ctor || !autoTable) throw new Error("PDF library failed to load correctly");
  return { JsPdfCtor: ctor as JsPdfCtor, autoTable: autoTable as AutoTable };
}

/** Rasterises the logo through a canvas so any browser-decodable format works; resolves null on CORS/timeout. */
export function loadLogoDataUrl(url?: string | null): Promise<string | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(null), LOGO_TIMEOUT_MS);
    img.crossOrigin = "anonymous";
    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext("2d")?.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

const longestWord = (doc: JsPdfDoc, text: string) =>
  Math.max(0, ...text.split(/[ \t\n]+/).map((w) => doc.getTextWidth(w)));
const longestLine = (doc: JsPdfDoc, text: string) =>
  Math.max(0, ...text.split("\n").map((l) => doc.getTextWidth(l)));

const FIT_TIERS = [
  { wrapBody: false, minFont: PDF_FONT_READABLE },
  { wrapBody: true, minFont: PDF_FONT_READABLE },
  { wrapBody: true, minFont: PDF_FONT_MIN },
];

function measurePdfColumns(doc: JsPdfDoc, head: string[], body: string[][], fontSize: number, wrapCol: number | null) {
  const pad = 2 * PDF_CELL_PAD + PDF_WIDTH_SLACK;
  doc.setFontSize(fontSize);
  return head.map((h, c) => {
    doc.setFont("helvetica", "bold");
    const headMin = longestWord(doc, h);
    const headIdeal = longestLine(doc, h);
    doc.setFont("helvetica", "normal");
    const measureCell = c === wrapCol ? longestWord : longestLine;
    const bodyMax = Math.max(0, ...body.map((row) => measureCell(doc, row[c] ?? "")));
    return { min: Math.max(headMin, bodyMax) + pad, ideal: Math.max(headIdeal, bodyMax) + pad };
  });
}

/**
 * Picks the largest font at which every column fits the printable width with
 * no word split: headers may wrap only between words, body cells never wrap
 * (except `wrapCol`, as a fallback, between words). When nothing fits, returns
 * the smallest layout and the width it needs, so the caller widens the page
 * rather than letting autotable break words.
 */
function fitPdfColumns(doc: JsPdfDoc, head: string[], body: string[][], available: number, wrapCol: number) {
  for (const { wrapBody, minFont } of FIT_TIERS) {
    for (let fs = PDF_FONT_MAX; fs >= minFont; fs -= PDF_FONT_STEP) {
      const cols = measurePdfColumns(doc, head, body, fs, wrapBody ? wrapCol : null);
      const minSum = cols.reduce((a, c) => a + c.min, 0);
      if (minSum > available) continue;
      const idealSum = cols.reduce((a, c) => a + c.ideal, 0);
      const widths =
        idealSum <= available
          ? cols.map((c) => c.ideal + ((available - idealSum) * c.ideal) / idealSum)
          : cols.map((c) => c.min + ((available - minSum) * (c.ideal - c.min)) / (idealSum - minSum));
      return { fontSize: fs, widths, requiredWidth: available, fits: true };
    }
  }
  const widths = measurePdfColumns(doc, head, body, PDF_FONT_MIN, wrapCol).map((c) => c.min);
  return { fontSize: PDF_FONT_MIN, widths, requiredWidth: widths.reduce((a, w) => a + w, 0), fits: false };
}

/** Creates the document on the requested paper, or on a wider custom page when the columns cannot fit it. */
export function createFittedPdf(
  JsPdfCtor: JsPdfCtor,
  opts: { paper: TablePaper; orientation: Orientation; head: string[]; body: string[][]; wrapCol: number },
) {
  const margin = TABLE_PAGE_MARGIN_MM;
  const paperSize = tablePageSize(opts.paper, opts.orientation);
  let doc = new JsPdfCtor({ orientation: opts.orientation, unit: "mm", format: opts.paper.toLowerCase() });
  const fit = fitPdfColumns(doc, opts.head, opts.body, paperSize.w - margin * 2, opts.wrapCol);
  const page = fit.fits ? paperSize : { w: fit.requiredWidth + margin * 2, h: paperSize.h };
  if (!fit.fits) {
    doc = new JsPdfCtor({ orientation: page.w > page.h ? "landscape" : "portrait", unit: "mm", format: [page.w, page.h] });
  }
  return { doc, page, fit, margin, available: page.w - margin * 2 };
}

/** Draws the school header, document heading and meta line on the first page; returns the y below it. */
export function drawPdfHeader(
  doc: JsPdfDoc,
  opts: { school: SchoolBrand; logo: string | null; heading: string; meta: string; margin: number; pageWidth: number },
) {
  const { school, logo, margin, pageWidth } = opts;
  let y = margin;
  const textX = logo ? margin + LOGO_SIZE_MM + 4 : pageWidth / 2;
  const align = logo ? "left" : "center";
  if (logo) doc.addImage(logo, "PNG", margin, y, LOGO_SIZE_MM, LOGO_SIZE_MM);
  doc.setTextColor(21, 42, 73);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(schoolTitle(school), textX, y + 6, { align });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const address = schoolAddress(school);
  if (address) doc.text(address, textX, y + 11, { align });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(37, 99, 235);
  doc.text(opts.heading.toUpperCase(), textX, y + 16.5, { align });
  y += Math.max(LOGO_SIZE_MM, 18) + 3;
  doc.setTextColor(60, 70, 90);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  // Standard PDF fonts are WinAnsi-encoded and cannot draw "→".
  const metaLines = doc.splitTextToSize(opts.meta.replace(/→/g, "to"), pageWidth - margin * 2);
  doc.text(metaLines, margin, y);
  return y + metaLines.length * 4 + 2;
}

/** Shared grid theme so every exported table looks the same. `tableWidth` must equal the sum of the fitted column widths. */
export const pdfTableTheme = (fontSize: number, tableWidth: number) => ({
  theme: "grid",
  rowPageBreak: "avoid",
  tableWidth,
  styles: {
    font: "helvetica",
    fontSize,
    cellPadding: PDF_CELL_PAD,
    overflow: "linebreak",
    valign: "middle",
    lineColor: [205, 220, 238],
    lineWidth: 0.2,
    textColor: [21, 42, 73],
  },
  headStyles: { fillColor: [234, 242, 255], textColor: [21, 42, 73], fontStyle: "bold", halign: "center" },
  footStyles: { fillColor: [234, 242, 255], textColor: [21, 42, 73], fontStyle: "bold" },
});

/** Moves to a new page when `height` mm no longer fits below `y`; returns the y to draw at. */
export function ensurePdfSpace(doc: JsPdfDoc, y: number, height: number, page: { h: number }, margin: number) {
  if (y + height <= page.h - margin - 4) return y;
  doc.addPage();
  return margin + 4;
}

const SUMMARY_LINE_MM = 4.5;

/** Lays out "Label: value" pairs as wrapped lines; `height` lets callers reserve space before drawing. */
export function layoutPdfSummary(doc: JsPdfDoc, items: [string, string][], available: number) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const lines = doc.splitTextToSize(items.map(([label, value]) => `${label}: ${value}`).join("     "), available);
  return { lines, height: lines.length * SUMMARY_LINE_MM };
}

/** Draws a laid-out summary; returns the y below it. */
export function drawPdfSummary(doc: JsPdfDoc, summary: { lines: string[]; height: number }, y: number, margin: number) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(21, 42, 73);
  doc.text(summary.lines, margin, y);
  return y + summary.height;
}

export function drawPdfPageFooters(doc: JsPdfDoc, label: string, page: { w: number; h: number }, margin: number) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(98, 114, 138);
    doc.text(label, margin, page.h - margin / 2);
    doc.text(`Page ${i} of ${pages}`, page.w - margin, page.h - margin / 2, { align: "right" });
  }
}
