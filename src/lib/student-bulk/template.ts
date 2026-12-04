import * as XLSX from "xlsx";
import {
  BulkUploadMode,
  CASTE_OPTIONS,
  DISABILITY_OPTIONS,
  GENDER_OPTIONS,
  SCHOLARSHIP_OPTIONS,
  getBulkColumns,
  getHeaderToKey,
} from "./columns";

const STUDENTS_SHEET = "Students";
const REFERENCE_SHEET = "Reference";

export interface TemplateReferenceData {
  academicYears: string[];
  classes: string[];
  sections: string[]; // formatted "Class > Section"
  batches: string[];
}

export interface ParsedStudentRow {
  rowNumber: number;
  [key: string]: string | number;
}

const buildReferenceRows = (ref: TemplateReferenceData, mode: BulkUploadMode): string[][] => {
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

  const isDirect = mode === "direct_admission";

  rows.push(["How to use this template"]);
  rows.push([`1. Fill one student per row on the "Students" sheet${isDirect ? " (Direct Admission / Existing Students)" : ""}.`]);
  rows.push(["2. Required columns: Full Name, Phone, Academic Year, Class, Batch."]);
  rows.push(["3. Copy Class / Section / Batch / Academic Year names EXACTLY as listed below."]);
  rows.push(["4. Leave optional cells blank if not applicable. Delete the example rows before uploading."]);
  rows.push(["5. Username & Password are optional — they are auto-generated when left blank."]);
  rows.push([
    isDirect
      ? "6. Any new Academic Year / Class / Section / Batch referenced will be offered for creation after upload."
      : "6. Any new Academic Year / Class / Section / Batch referenced will be offered for creation after upload — you'll be asked to confirm before they're created.",
  ]);
  if (isDirect) {
    rows.push([
      "7. Admission Date is optional — leave blank to default to the first day of the student's Academic Year.",
    ]);
    rows.push([
      "8. Current Outstanding Balance is optional — leave blank to import with no balance (0). You can set or bulk-update balances afterwards from Accounting → Outstanding Balances, without re-uploading student records.",
    ]);
  } else {
    rows.push([
      "7. Imported students are created as pending admission — they appear under Pending Admissions until formally admitted in Accounting.",
    ]);
  }
  rows.push([""]);

  section("Valid Academic Years", ref.academicYears);
  section("Valid Classes", ref.classes);
  section("Valid Sections (Class > Section)", ref.sections);
  section("Valid Batches", ref.batches);
  section("Gender values", GENDER_OPTIONS);
  section("Caste / Ethnicity values", CASTE_OPTIONS);
  section("Disability Type values", DISABILITY_OPTIONS);
  section("Scholarship Type values", SCHOLARSHIP_OPTIONS);

  return rows;
};

export const downloadStudentTemplate = (
  ref: TemplateReferenceData,
  mode: BulkUploadMode = "pending_admission",
) => {
  const columns = getBulkColumns(mode);
  const headers = columns.map((c) => c.header);
  const exampleRow = columns.map((c) => c.example);

  const studentsSheet = XLSX.utils.aoa_to_sheet([headers, exampleRow]);
  studentsSheet["!cols"] = columns.map((c) => ({
    wch: Math.max(c.header.length + 2, 14),
  }));

  const referenceSheet = XLSX.utils.aoa_to_sheet(buildReferenceRows(ref, mode));
  referenceSheet["!cols"] = [{ wch: 48 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, studentsSheet, STUDENTS_SHEET);
  XLSX.utils.book_append_sheet(workbook, referenceSheet, REFERENCE_SHEET);

  XLSX.writeFile(
    workbook,
    mode === "direct_admission"
      ? "student-direct-admission-template.xlsx"
      : "student-bulk-template.xlsx",
  );
};

export const parseStudentWorkbook = async (
  file: File,
  mode: BulkUploadMode = "pending_admission",
): Promise<ParsedStudentRow[]> => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  const sheetName =
    workbook.SheetNames.find((name) => name === STUDENTS_SHEET) ||
    workbook.SheetNames[0];
  if (!sheetName) return [];

  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: "",
  });

  if (matrix.length === 0) return [];

  const headerRow = matrix[0].map((cell) => String(cell ?? ""));
  const headerToKey = getHeaderToKey(mode);
  const keyByIndex = headerRow.map((header) => headerToKey(header));

  const rows: ParsedStudentRow[] = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const cells = matrix[i];
    const row: ParsedStudentRow = { rowNumber: i + 1 };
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

export const downloadCredentialsWorkbook = (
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
  XLSX.writeFile(workbook, "student-credentials.xlsx");
};

export const downloadBulkResetCredentialsWorkbook = (
  credentials: Array<{
    fullname: string;
    admissionNumber: string | null;
    username: string;
    password: string;
  }>,
  fileName = "student-credentials-reset.xlsx",
) => {
  const data = [
    ["Student Name", "Admission No", "Username", "Password"],
    ...credentials.map((c) => [c.fullname, c.admissionNumber ?? "—", c.username, c.password]),
  ];
  const sheet = XLSX.utils.aoa_to_sheet(data);
  sheet["!cols"] = [{ wch: 28 }, { wch: 16 }, { wch: 22 }, { wch: 16 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Credentials");
  XLSX.writeFile(workbook, fileName);
};
