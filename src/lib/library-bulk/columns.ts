// Single source of truth for the bulk-books spreadsheet.
export interface BulkBookColumn {
  key: string;
  header: string;
  required: boolean;
  example: string;
  description?: string;
  enumOptions?: string[];
}

export const LANGUAGE_OPTIONS = ["English", "Nepali", "Hindi", "Sanskrit", "Other"];
export const CONDITION_OPTIONS = ["excellent", "good", "fair", "poor"];
export const BOOK_STATUS_OPTIONS = ["available", "issued", "lost", "damaged", "maintenance"];

// Compulsory fields are marked required: true.
// Optional fields are required: false — they can be left blank.
export const BULK_BOOK_COLUMNS: BulkBookColumn[] = [
  {
    key: "title",
    header: "Title *",
    required: true,
    example: "The Great Gatsby",
    description: "Compulsory: Book title",
  },
  {
    key: "author",
    header: "Author *",
    required: true,
    example: "F. Scott Fitzgerald",
    description: "Compulsory: Author name",
  },
  {
    key: "category",
    header: "Category *",
    required: true,
    example: "Fiction",
    description: "Compulsory: Category name (will be auto-created if not exists)",
  },
  {
    key: "isbn",
    header: "ISBN",
    required: false,
    example: "9780743273565",
    description: "Optional: Unique ISBN — leave blank if not available",
  },
  {
    key: "publisher",
    header: "Publisher",
    required: false,
    example: "Scribner",
    description: "Optional",
  },
  {
    key: "publishedYear",
    header: "Published Year",
    required: false,
    example: "1925",
    description: "Optional: YYYY (1000 - current year)",
  },
  {
    key: "totalPages",
    header: "Total Pages",
    required: false,
    example: "180",
    description: "Optional: Number of pages",
  },
  {
    key: "language",
    header: "Language",
    required: false,
    example: "English",
    enumOptions: LANGUAGE_OPTIONS,
    description: "Optional: defaults to English",
  },
  {
    key: "description",
    header: "Description",
    required: false,
    example: "A classic American novel",
    description: "Optional: Short description",
  },
  {
    key: "coverImage",
    header: "Cover Image URL",
    required: false,
    example: "https://example.com/cover.jpg",
    description: "Optional: URL to cover image",
  },
  {
    key: "quantity",
    header: "Quantity *",
    required: true,
    example: "2",
    description: "Compulsory: Number of copies (1-100)",
  },
  {
    key: "shelfLocation",
    header: "Shelf Location",
    required: false,
    example: "A-12",
    description: "Optional: Library shelf / location",
  },
  {
    key: "condition",
    header: "Condition",
    required: false,
    example: "good",
    enumOptions: CONDITION_OPTIONS,
    description: "Optional: defaults to good",
  },
  {
    key: "barcode",
    header: "Barcode (Optional)",
    required: false,
    example: "",
    description: "Optional: Leave blank to auto-generate unique barcodes",
  },
  {
    key: "notes",
    header: "Notes",
    required: false,
    example: "",
    description: "Optional: Any notes about the book copies",
  },
];

const normalizeHeader = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");

export const headerToKey = (() => {
  const map = new Map<string, string>();
  for (const col of BULK_BOOK_COLUMNS) {
    map.set(normalizeHeader(col.header), col.key);
    map.set(normalizeHeader(col.key), col.key);
  }
  // Aliases for common header variations
  map.set(normalizeHeader("title"), "title");
  map.set(normalizeHeader("book title"), "title");
  map.set(normalizeHeader("author"), "author");
  map.set(normalizeHeader("category"), "category");
  map.set(normalizeHeader("category name"), "category");
  map.set(normalizeHeader("isbn"), "isbn");
  map.set(normalizeHeader("publisher"), "publisher");
  map.set(normalizeHeader("published year"), "publishedYear");
  map.set(normalizeHeader("publishedyear"), "publishedYear");
  map.set(normalizeHeader("year"), "publishedYear");
  map.set(normalizeHeader("total pages"), "totalPages");
  map.set(normalizeHeader("pages"), "totalPages");
  map.set(normalizeHeader("language"), "language");
  map.set(normalizeHeader("description"), "description");
  map.set(normalizeHeader("cover image"), "coverImage");
  map.set(normalizeHeader("cover image url"), "coverImage");
  map.set(normalizeHeader("coverImage"), "coverImage");
  map.set(normalizeHeader("quantity"), "quantity");
  map.set(normalizeHeader("copies"), "quantity");
  map.set(normalizeHeader("qty"), "quantity");
  map.set(normalizeHeader("shelf location"), "shelfLocation");
  map.set(normalizeHeader("location"), "shelfLocation");
  map.set(normalizeHeader("condition"), "condition");
  map.set(normalizeHeader("barcode"), "barcode");
  map.set(normalizeHeader("notes"), "notes");
  return (header: string) => map.get(normalizeHeader(header));
})();
