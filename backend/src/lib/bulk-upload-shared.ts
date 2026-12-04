import { z } from "zod";

// Generic building blocks shared by every bulk-upload validate/commit
// pipeline (currently the Asset register and Library book imports — see
// asset.service.ts / library.service.ts). Row-level identity checks and
// name-lookup resolution stay in each feature's own service; only the
// primitives that are identical everywhere live here.

/** Loose optional-string cell: Excel hands back numbers/booleans/blanks, so
 * every value is coerced to a trimmed string (or undefined) here and the
 * feature-specific schema handles required/format checks per field. */
export const bulkCell = z.preprocess((value) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return String(value);
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : undefined;
}, z.string().max(1000).optional());

export const normalizeLookupKey = (value: string) =>
  value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");

export interface BulkFieldError {
  field: string;
  message: string;
  /** Set when the error means "this name doesn't exist yet" rather than a
   * real data problem, so callers can offer to create it instead of just
   * rejecting the row. */
  code?: string;
}

export const checkMaxLength = (
  errors: BulkFieldError[],
  field: string,
  label: string,
  value: string | undefined,
  max: number,
) => {
  if (value && value.length > max) {
    errors.push({ field, message: `${label} cannot exceed ${max} characters` });
  }
};

export interface BulkRowSummary {
  total: number;
  valid: number;
  invalid: number;
}

export const summarizeBulkRows = (rows: Array<{ valid: boolean }>): BulkRowSummary => ({
  total: rows.length,
  valid: rows.filter((r) => r.valid).length,
  invalid: rows.filter((r) => !r.valid).length,
});

/** Counts of a key's occurrences within the uploaded file (case-insensitive)
 * — flags duplicates that only exist within this one upload, as distinct
 * from ones that already exist in the database. */
export const countWithinFile = <T>(
  rows: T[],
  selector: (row: T) => string | undefined,
): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const raw = selector(row);
    if (!raw) continue;
    const key = raw.toLowerCase();
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
};

/** Builds a normalized-name -> item lookup, tolerant of case/punctuation/spacing. */
export function buildNameLookup<T>(items: T[], nameOf: (item: T) => string): Map<string, T> {
  const map = new Map<string, T>();
  for (const item of items) {
    map.set(normalizeLookupKey(nameOf(item)), item);
  }
  return map;
}
