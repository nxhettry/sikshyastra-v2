import * as XLSX from "xlsx";
import { BulkColumn, buildHeaderToKey } from "./columns";

// Generic .xlsx template download + parse, shared by every bulk-upload
// dialog (Assets, Library books, ...) — mirrors the approach in
// src/lib/student-bulk/template.ts, generalized over an arbitrary column set
// and reference sheet instead of being hardcoded to student fields.

export interface ParsedBulkRow {
  rowNumber: number;
  [key: string]: string | number;
}

export interface ReferenceSection {
  title: string;
  values: string[];
}

export interface BulkTemplateConfig {
  columns: BulkColumn[];
  sheetName: string;
  fileName: string;
  instructions: string[];
  referenceSections?: ReferenceSection[];
}

const REFERENCE_SHEET = "Reference";

const buildReferenceRows = (instructions: string[], sections: ReferenceSection[]): string[][] => {
  const rows: string[][] = [];
  rows.push(["How to use this template"]);
  for (const line of instructions) rows.push([line]);
  rows.push([""]);

  for (const section of sections) {
    rows.push([section.title]);
    if (section.values.length === 0) {
      rows.push(["(none configured yet)"]);
    } else {
      for (const value of section.values) rows.push([value]);
    }
    rows.push([""]);
  }

  return rows;
};

export const downloadBulkTemplate = (config: BulkTemplateConfig) => {
  const headers = config.columns.map((c) => c.header);
  const exampleRow = config.columns.map((c) => c.example);

  const dataSheet = XLSX.utils.aoa_to_sheet([headers, exampleRow]);
  dataSheet["!cols"] = config.columns.map((c) => ({
    wch: Math.max(c.header.length + 2, 14),
  }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, dataSheet, config.sheetName);

  if (config.referenceSections && config.referenceSections.length > 0) {
    const referenceSheet = XLSX.utils.aoa_to_sheet(
      buildReferenceRows(config.instructions, config.referenceSections),
    );
    referenceSheet["!cols"] = [{ wch: 56 }];
    XLSX.utils.book_append_sheet(workbook, referenceSheet, REFERENCE_SHEET);
  }

  XLSX.writeFile(workbook, config.fileName);
};

export const parseBulkWorkbook = async (
  file: File,
  columns: BulkColumn[],
  sheetName: string,
): Promise<ParsedBulkRow[]> => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  const resolvedSheetName =
    workbook.SheetNames.find((name) => name === sheetName) || workbook.SheetNames[0];
  if (!resolvedSheetName) return [];

  const sheet = workbook.Sheets[resolvedSheetName];
  const matrix = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: "",
  });

  if (matrix.length === 0) return [];

  const headerRow = matrix[0].map((cell) => String(cell ?? ""));
  const headerToKey = buildHeaderToKey(columns);
  const keyByIndex = headerRow.map((header) => headerToKey(header));

  const rows: ParsedBulkRow[] = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const cells = matrix[i];
    const row: ParsedBulkRow = { rowNumber: i + 1 };
    let hasValue = false;

    cells.forEach((cell, index) => {
      const key = keyByIndex[index];
      if (!key) return;
      const value = typeof cell === "number" ? cell : String(cell ?? "").trim();
      if (value !== "" && value !== undefined) {
        row[key] = value;
        hasValue = true;
      }
    });

    if (hasValue) rows.push(row);
  }

  return rows;
};
