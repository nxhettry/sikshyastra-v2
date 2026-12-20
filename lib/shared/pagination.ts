import { z } from "zod";

/**
 * List query parameters shared by every paginated endpoint and the DataTable:
 * `?page=1&pageSize=25&sort=name:asc,dueOn:desc&q=…`. Pages are 1-based.
 */

export const PAGE_SIZES = [25, 50, 100, 500] as const;
export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 500;
const MAX_SORT_FIELDS = 3;
const MAX_SEARCH_LENGTH = 100;

export type SortDirection = "asc" | "desc";
export interface SortField {
  field: string;
  direction: SortDirection;
}

const SORT_PART = /^([A-Za-z][A-Za-z0-9_.]{0,63}):(asc|desc)$/;

export const parseSort = (value: string | null | undefined): SortField[] | null => {
  if (!value) return [];
  const parts = value.split(",");
  if (parts.length > MAX_SORT_FIELDS) return null;
  const fields: SortField[] = [];
  for (const part of parts) {
    const match = SORT_PART.exec(part.trim());
    if (!match) return null;
    fields.push({ field: match[1]!, direction: match[2] as SortDirection });
  }
  return fields;
};

export const formatSort = (fields: readonly SortField[]): string | undefined =>
  fields.length ? fields.map((f) => `${f.field}:${f.direction}`).join(",") : undefined;

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  sort: z
    .string()
    .optional()
    .transform((value, ctx) => {
      const fields = parseSort(value);
      if (fields === null) {
        ctx.addIssue({ code: "custom", message: "sort must look like field:asc,other:desc" });
        return z.NEVER;
      }
      return fields;
    }),
  q: z.string().trim().max(MAX_SEARCH_LENGTH).optional(),
});

export type ListQuery = z.infer<typeof listQuerySchema>;

/** One page of a list, as every list endpoint returns it. */
export interface Page<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
}

export const pageCount = (total: number, pageSize: number): number => Math.max(1, Math.ceil(total / pageSize));

/** Restricts sorting to the columns a list allows, so a client cannot order by arbitrary fields. */
export const allowedSort = <F extends string>(fields: readonly SortField[], allowed: readonly F[]): (SortField & { field: F })[] =>
  fields.filter((f): f is SortField & { field: F } => (allowed as readonly string[]).includes(f.field));
