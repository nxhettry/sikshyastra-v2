"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DataColumn<T> {
  key: string;
  label: string;
  numeric?: boolean;
  render: (row: T) => ReactNode;
  /** Makes the column sortable; nulls sort last. */
  sortValue?: (row: T) => string | number | null;
}

interface DataTableProps<T> {
  columns: DataColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyText: string;
  initialSort?: { key: string; desc: boolean };
  /** Caps the height and scrolls with a sticky header. */
  maxHeightClass?: string;
}

const compare = (a: string | number | null, b: string | number | null) => {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
};

export function DataTable<T>({ columns, rows, rowKey, emptyText, initialSort, maxHeightClass }: DataTableProps<T>) {
  const [sort, setSort] = useState(initialSort ?? null);

  const sorted = useMemo(() => {
    const column = sort && columns.find((c) => c.key === sort.key);
    if (!column?.sortValue) return rows;
    const direction = sort!.desc ? -1 : 1;
    return [...rows].sort((a, b) => {
      const av = column.sortValue!(a);
      const bv = column.sortValue!(b);
      // Keep nulls last in both directions.
      if (av == null || bv == null) return compare(av, bv);
      return compare(av, bv) * direction;
    });
  }, [rows, columns, sort]);

  const toggleSort = useCallback(
    (column: DataColumn<T>) =>
      setSort((prev) => ({ key: column.key, desc: prev?.key === column.key ? !prev.desc : !!column.numeric })),
    [],
  );

  return (
    <div
      className={cn(
        "overflow-auto rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900",
        maxHeightClass,
      )}
    >
      <table className="w-full text-sm">
        <thead className="sticky top-0 z-10 bg-gray-50 dark:bg-gray-800">
          <tr className="border-b border-gray-100 dark:border-gray-800">
            {columns.map((column) => (
              <th
                key={column.key}
                aria-sort={sort?.key === column.key ? (sort.desc ? "descending" : "ascending") : undefined}
                className={cn(
                  "px-4 py-2.5 text-xs font-medium text-gray-500 whitespace-nowrap",
                  column.numeric ? "text-right" : "text-left",
                )}
              >
                {column.sortValue ? (
                  <button
                    onClick={() => toggleSort(column)}
                    className="inline-flex items-center gap-1 hover:text-gray-900 dark:hover:text-gray-100"
                  >
                    {column.label}
                    {sort?.key === column.key &&
                      (sort.desc ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                  </button>
                ) : (
                  column.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-gray-500">
                {emptyText}
              </td>
            </tr>
          ) : (
            sorted.map((row) => (
              <tr key={rowKey(row)} className="border-b border-gray-50 dark:border-gray-800 last:border-0">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      "px-4 py-2.5 text-gray-700 dark:text-gray-300",
                      column.numeric && "text-right tabular-nums",
                    )}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
