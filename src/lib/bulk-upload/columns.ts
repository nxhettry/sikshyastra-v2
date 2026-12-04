// Generic column model shared by every bulk-upload template (Assets, Library
// books, ...). Both the template generator and the uploaded-file parser read
// the same column list, so headers and their mapping to row keys can never
// drift apart — mirrors the pattern in src/lib/student-bulk/columns.ts.

export interface BulkColumn {
  key: string;
  header: string;
  required: boolean;
  example: string;
  /** Accepted values for enum-ish columns, shown on the Reference sheet. */
  enumOptions?: string[];
}

const normalizeHeader = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");

export const buildHeaderToKey = (columns: BulkColumn[]) => {
  const map = new Map<string, string>();
  for (const col of columns) {
    map.set(normalizeHeader(col.header), col.key);
    map.set(normalizeHeader(col.key), col.key);
  }
  return (header: string) => map.get(normalizeHeader(header));
};
