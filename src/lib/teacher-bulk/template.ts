import * as XLSX from "xlsx";
import { BULK_TEACHER_COLUMNS, TEACHER_ROLE_OPTIONS, headerToKey } from "./columns";

const TEACHERS_SHEET = "Teachers";
const REFERENCE_SHEET = "Reference";

export interface TeacherTemplateReferenceData {
  departments: string[];
}

export interface ParsedTeacherRow {
  rowNumber: number;
  [key: string]: string | number;
}

const buildReferenceRows = (ref: TeacherTemplateReferenceData): string[][] => {
  const rows: string[][] = [];
  const section = (title: string, values: string[]) => {
    rows.push([title]);
    if (values.length === 0) {
      rows.push(["(none configured yet)"]);
    } else {
      for (const value of values) rows.push([value]);
    }
    rows.push([""]);
  };

  rows.push(["How to use this template"]);
  rows.push(['1. Fill one teacher/staff per row on the "Teachers" sheet.']);
  rows.push(["2. Required columns: Full Name, Phone, Role."]);
  rows.push(["3. Copy Department / Role names EXACTLY as listed below (case-insensitive)."]);
  rows.push(["4. Leave optional cells blank if not applicable. Delete the example row before uploading."]);
  rows.push(["5. Username & Password are optional — they are auto-generated when left blank."]);
  rows.push(["6. Department must already exist — create it first if missing. Rows referencing an unknown Department will fail validation."]);
  rows.push(["7. Is Active accepts Y/N, True/False, 1/0 — leave blank to default to Active."]);
  rows.push([""]);

  section("Valid Roles", TEACHER_ROLE_OPTIONS);
  section("Valid Departments", ref.departments);

  return rows;
};

export const downloadTeacherTemplate = (ref: TeacherTemplateReferenceData) => {
  const headers = BULK_TEACHER_COLUMNS.map((c) => c.header);
  const exampleRow = BULK_TEACHER_COLUMNS.map((c) => c.example);

  const teachersSheet = XLSX.utils.aoa_to_sheet([headers, exampleRow]);
  teachersSheet["!cols"] = BULK_TEACHER_COLUMNS.map((c) => ({
    wch: Math.max(c.header.length + 2, 14),
  }));

  const referenceSheet = XLSX.utils.aoa_to_sheet(buildReferenceRows(ref));
  referenceSheet["!cols"] = [{ wch: 48 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, teachersSheet, TEACHERS_SHEET);
  XLSX.utils.book_append_sheet(workbook, referenceSheet, REFERENCE_SHEET);

  XLSX.writeFile(workbook, "teacher-bulk-template.xlsx");
};

export const parseTeacherWorkbook = async (file: File): Promise<ParsedTeacherRow[]> => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  const sheetName =
    workbook.SheetNames.find((name) => name === TEACHERS_SHEET) || workbook.SheetNames[0];
  if (!sheetName) return [];

  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: "",
  });

  if (matrix.length === 0) return [];

  const headerRow = matrix[0].map((cell) => String(cell ?? ""));
  const keyByIndex = headerRow.map((header) => headerToKey(header));

  const rows: ParsedTeacherRow[] = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const cells = matrix[i];
    const row: ParsedTeacherRow = { rowNumber: i + 1 };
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

export const downloadTeacherCredentialsWorkbook = (
  credentials: Array<{
    rowNumber: number;
    fullname: string;
    username: string;
    password: string;
  }>,
) => {
  const data = [
    ["Row", "Full Name", "Username", "Password"],
    ...credentials.map((c) => [c.rowNumber, c.fullname, c.username, c.password]),
  ];
  const sheet = XLSX.utils.aoa_to_sheet(data);
  sheet["!cols"] = [{ wch: 6 }, { wch: 28 }, { wch: 24 }, { wch: 16 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Credentials");
  XLSX.writeFile(workbook, "teacher-credentials.xlsx");
};
