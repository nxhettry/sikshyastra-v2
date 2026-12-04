import type { BulkColumn } from "@/lib/bulk-upload/columns";

// Single source of truth for the bulk-book spreadsheet — mirrors
// src/lib/student-bulk/columns.ts. `key` matches BulkBookRow field names.
export const BULK_BOOK_COLUMNS: BulkColumn[] = [
  { key: "title", header: "Title", required: true, example: "The Alchemist" },
  { key: "author", header: "Author", required: true, example: "Paulo Coelho" },
  { key: "categoryName", header: "Category", required: true, example: "Fiction" },
  { key: "isbn", header: "ISBN", required: false, example: "" },
  { key: "quantity", header: "Copies to add", required: false, example: "1" },
  { key: "publisher", header: "Publisher", required: false, example: "" },
  { key: "publishedYear", header: "Published Year", required: false, example: "" },
  { key: "publishedYearBs", header: "Published Year (BS)", required: false, example: "" },
  { key: "acquisitionDate", header: "Acquisition Date (YYYY-MM-DD)", required: false, example: "" },
  { key: "acquisitionDateBs", header: "Acquisition Date (BS)", required: false, example: "" },
  { key: "language", header: "Language", required: false, example: "English" },
  { key: "description", header: "Description", required: false, example: "" },
];

export const BOOK_BULK_INSTRUCTIONS = [
  '1. Fill one book title per row on the "Books" sheet.',
  "2. Required columns: Title, Author, Category.",
  "3. Copy Category names EXACTLY as listed below — any new category referenced will be offered for creation after upload.",
  "4. Copies to add generates that many barcoded physical copies for the title (default 1); barcodes are assigned automatically.",
  "5. Published Year takes an AD/Gregorian year. To enter a Bikram Sambat year instead, put it in Published Year (BS) — fill one or the other, never both. BS years are converted to AD automatically.",
  "6. Acquisition Date is the day each copy of this title was accessioned, in YYYY-MM-DD. To enter a Bikram Sambat day instead, put it in Acquisition Date (BS) as YYYY/MM/DD — again fill one or the other, never both. Leave both blank to stamp every copy with today's date.",
  "7. Leave optional cells blank if not applicable. Delete the example row before uploading.",
];
