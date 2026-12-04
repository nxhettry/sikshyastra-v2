import * as XLSX from "xlsx";
import { BULK_BOOK_COLUMNS, BulkBookColumn } from "./columns";

const BOOKS_SHEET = "Books";
const REFERENCE_SHEET = "Reference";
const INSTRUCTIONS_SHEET = "Instructions";

export interface LibraryTemplateReferenceData {
  categories: string[];
}

export interface ParsedBookRow {
  rowNumber: number;
  [key: string]: string | number;
}

const buildReferenceRows = (ref: LibraryTemplateReferenceData): string[][] => {
  const rows: string[][] = [];

  const section = (title: string, values: string[], note?: string) => {
    rows.push([title]);
    if (note) rows.push([note]);
    if (values.length === 0) {
      rows.push(["(none configured yet — new categories will be auto-created)"]);
    } else {
      for (const value of values) rows.push([value]);
    }
    rows.push([""]);
  };

  rows.push(["Reference Data — Copy values EXACTLY as shown"]);
  rows.push([""]);
  section("Valid Categories (copy name exactly)", ref.categories);
  rows.push(["Language values"]);
  for (const v of ["English", "Nepali", "Hindi", "Sanskrit", "Other"]) rows.push([v]);
  rows.push([""]);
  rows.push(["Condition values"]);
  for (const v of ["excellent", "good", "fair", "poor"]) rows.push([v]);
  rows.push([""]);

  return rows;
};

const buildInstructionRows = (): string[][] => {
  return [
    ["Bulk Books Import — Instructions"],
    [""],
    ["COMPULSORY FIELDS (marked with *):"],
    ["  • Title * — Book title (required)"],
    ["  • Author * — Author name (required)"],
    ["  • Category * — Category name e.g. Fiction, Science, History (required; will be auto-created if missing)"],
    ["  • Quantity * — Number of copies to create (1-100, required)"],
    [""],
    ["OPTIONAL FIELDS (leave blank if not applicable):"],
    ["  • ISBN — unique identifier; must be unique across library if provided"],
    ["  • Publisher — publisher name"],
    ["  • Published Year — YYYY (1000 to current year)"],
    ["  • Total Pages — number of pages (≥1)"],
    ["  • Language — English / Nepali / Hindi / Sanskrit / Other (defaults to English)"],
    ["  • Description — short description"],
    ["  • Cover Image URL — link to cover image"],
    ["  • Shelf Location — e.g. A-12, Main Library"],
    ["  • Condition — excellent / good / fair / poor (defaults to good)"],
    ["  • Barcode (Optional) — leave blank to auto-generate unique barcodes per copy"],
    ["  • Notes — any notes"],
    [""],
    ["How to use:"],
    ["  1. Fill one book per row on the 'Books' sheet. Keep the header row."],
    ["  2. Delete the example row before uploading (or leave it — it will be validated)."],
    ["  3. Required columns (Title, Author, Category, Quantity) must not be blank."],
    ["  4. Copy Category names exactly as listed on the 'Reference' sheet (case-insensitive). New categories will be auto-created."],
    ["  5. Quantity controls how many physical copies are generated; barcodes are auto-generated if blank."],
    ["  6. Save as .xlsx and upload via the Bulk Books → Choose File flow."],
    ["  7. Max 200 rows per upload."],
    [""],
    ["Tips:"],
    ["  • ISBN must be unique — duplicates in file or against existing books will be flagged."],
    ["  • Barcode must be unique if provided — duplicates will be flagged."],
    [""],
  ];
};

export const downloadLibraryBooksTemplate = (ref: LibraryTemplateReferenceData) => {
  const headers = BULK_BOOK_COLUMNS.map((c) => c.header);
  const exampleRow = BULK_BOOK_COLUMNS.map((c) => c.example);

  // Books sheet with headers + example
  const booksSheet = XLSX.utils.aoa_to_sheet([headers, exampleRow]);

  // Style widths
  booksSheet["!cols"] = BULK_BOOK_COLUMNS.map((c) => ({
    wch: Math.max(c.header.length + 2, 14, c.example.length + 2),
  }));

  // Freeze header row
  booksSheet["!freeze"] = { xSplit: 0, ySplit: 1 } as any;

  // Add auto-filter
  booksSheet["!autofilter"] = { ref: `A1:${XLSX.utils.encode_col(BULK_BOOK_COLUMNS.length - 1)}1` } as any;

  const referenceSheet = XLSX.utils.aoa_to_sheet(buildReferenceRows(ref));
  referenceSheet["!cols"] = [{ wch: 48 }];

  const instructionsSheet = XLSX.utils.aoa_to_sheet(buildInstructionRows());
  instructionsSheet["!cols"] = [{ wch: 80 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, booksSheet, BOOKS_SHEET);
  XLSX.utils.book_append_sheet(workbook, instructionsSheet, INSTRUCTIONS_SHEET);
  XLSX.utils.book_append_sheet(workbook, referenceSheet, REFERENCE_SHEET);

  XLSX.writeFile(workbook, "library-books-bulk-template.xlsx");
};

export const parseLibraryWorkbook = async (file: File): Promise<ParsedBookRow[]> => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  const sheetName =
    workbook.SheetNames.find((name) => name === BOOKS_SHEET) || workbook.SheetNames[0];
  if (!sheetName) return [];

  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: "",
  });

  if (matrix.length === 0) return [];

  const headerRow = matrix[0].map((cell) => String(cell ?? ""));
  // Use columns headerToKey
  const { headerToKey } = await import("./columns");
  const keyByIndex = headerRow.map((header) => headerToKey(header));

  const rows: ParsedBookRow[] = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const cells = matrix[i];
    const row: ParsedBookRow = { rowNumber: i + 1 };
    let hasValue = false;

    cells.forEach((cell, index) => {
      const key = keyByIndex[index];
      if (!key) return;
      const raw = typeof cell === "number" ? cell : String(cell ?? "").trim();
      if (raw !== "" && raw !== undefined && raw !== null) {
        // Preserve numbers for numeric fields, strings otherwise
        row[key] = raw as string | number;
        hasValue = true;
      }
    });

    if (hasValue) rows.push(row);
  }

  return rows;
};

// For direct re-use in bulk upload flow — validates locally before hitting backend
export interface LocalBookValidation {
  rowNumber: number;
  valid: boolean;
  errors: Array<{ field: string; message: string }>;
  preview: Record<string, string>;
}

export const validateBookRowsLocally = (rows: ParsedBookRow[]): LocalBookValidation[] => {
  const seenIsbns = new Map<string, number>();
  const seenBarcodes = new Map<string, number>();

  return rows.map((row) => {
    const errors: Array<{ field: string; message: string }> = [];
    const title = String(row.title ?? "").trim();
    const author = String(row.author ?? "").trim();
    const category = String(row.category ?? "").trim();

    if (!title) errors.push({ field: "title", message: "Title is required" });
    if (!author) errors.push({ field: "author", message: "Author is required" });
    if (!category) errors.push({ field: "category", message: "Category is required" });

    const isbn = String(row.isbn ?? "").trim();
    if (isbn) {
      if (seenIsbns.has(isbn)) {
        errors.push({ field: "isbn", message: `Duplicate ISBN in file (also row ${seenIsbns.get(isbn)})` });
      } else {
        seenIsbns.set(isbn, row.rowNumber);
      }
    }

    const barcode = String(row.barcode ?? "").trim();
    if (barcode) {
      if (seenBarcodes.has(barcode)) {
        errors.push({ field: "barcode", message: `Duplicate barcode in file (also row ${seenBarcodes.get(barcode)})` });
      } else {
        seenBarcodes.set(barcode, row.rowNumber);
      }
    }

    const yearRaw = row.publishedYear;
    if (yearRaw !== undefined && String(yearRaw).trim() !== "") {
      const y = Number(yearRaw);
      if (!Number.isInteger(y) || y < 1000 || y > new Date().getFullYear()) {
        errors.push({ field: "publishedYear", message: `Published Year must be integer 1000-${new Date().getFullYear()}` });
      }
    }

    const pagesRaw = row.totalPages;
    if (pagesRaw !== undefined && String(pagesRaw).trim() !== "") {
      const p = Number(pagesRaw);
      if (!Number.isInteger(p) || p < 1) {
        errors.push({ field: "totalPages", message: "Total Pages must be integer ≥1" });
      }
    }

    const qtyRaw = row.quantity;
    if (qtyRaw === undefined || String(qtyRaw).trim() === "") {
      errors.push({ field: "quantity", message: "Quantity is required (1-100)" });
    } else {
      const q = Number(qtyRaw);
      if (!Number.isInteger(q) || q < 1 || q > 100) {
        errors.push({ field: "quantity", message: "Quantity must be integer 1-100" });
      } else if (String(row.barcode ?? "").trim() && q > 1) {
        errors.push({ field: "barcode", message: "When Barcode is provided, Quantity must be 1" });
      }
    }

    const conditionRaw = String(row.condition ?? "").trim().toLowerCase();
    if (conditionRaw && !["excellent", "good", "fair", "poor"].includes(conditionRaw)) {
      errors.push({ field: "condition", message: "Condition must be excellent / good / fair / poor" });
    }

    return {
      rowNumber: row.rowNumber,
      valid: errors.length === 0,
      errors,
      preview: {
        title: title || "—",
        author: author || "—",
        category: category || "—",
        isbn: isbn || "—",
        quantity: row.quantity !== undefined && String(row.quantity).trim() !== "" ? String(row.quantity) : "—",
      },
    };
  });
};
