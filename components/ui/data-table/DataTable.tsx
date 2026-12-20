"use client";

import "./column-meta";
import { Checkbox, Skeleton, Table, Text } from "@mantine/core";
import { IconArrowDown, IconArrowUp, IconSelector } from "@tabler/icons-react";
import {
  type Cell,
  type ColumnDef,
  type Header,
  type OnChangeFn,
  type Row,
  type RowSelectionState,
  type SortingState,
  type TableState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useTranslations } from "next-intl";
import { type ReactNode, memo, useMemo, useRef, useState } from "react";
import { TablePagination, type TablePaginationProps } from "./TablePagination";
import classes from "./DataTable.module.css";

const DEFAULT_ROW_HEIGHT = 49;
const DEFAULT_VIRTUAL_HEIGHT = 560;
const OVERSCAN = 10;
const SKELETON_ROWS = 5;

export interface DataTableProps<T> {
  /** Accessible name of the table. */
  label: string;
  data: T[];
  // Column value types differ per column; TanStack's own examples type the array this way.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  getRowId: (row: T) => string;

  /** Controlled sorting. With `pagination`, sorting is the server's job (manual). */
  sorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState>;

  /** Turns on the checkbox column. Keys are row ids, so a selection survives paging. */
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;
  /** Shown above the table while rows are selected (bulk actions). */
  selectionActions?: (selectedIds: string[]) => ReactNode;

  /** Server pagination. Without it every row in `data` is shown. */
  pagination?: TablePaginationProps;

  /** First load: skeleton rows. */
  loading?: boolean;
  /** Refetch in the background: current rows dimmed. */
  fetching?: boolean;
  empty?: ReactNode;

  /** Render only the rows in view; for long lists. */
  virtualize?: boolean;
  /** Scroll height in px; default 560 when virtualised, unbounded otherwise. */
  maxHeight?: number;
  estimateRowHeight?: number;

  onRowClick?: (row: T) => void;
}

const alignClass = (align?: "left" | "center" | "right") =>
  align === "right" ? classes.right : align === "center" ? classes.center : undefined;

/** Header and footer cells: alignment only. */
function edgeClass<T>(header: Header<T, unknown>): string | undefined {
  return alignClass(header.column.columnDef.meta?.align);
}

function cellClass<T>(cell: Cell<T, unknown>): string | undefined {
  const meta = cell.column.columnDef.meta;
  return [alignClass(meta?.align), meta?.mono ? classes.mono : undefined].filter(Boolean).join(" ") || undefined;
}

function SortIcon({ direction }: { direction: false | "asc" | "desc" }) {
  if (direction === "asc") return <IconArrowUp size={14} aria-hidden />;
  if (direction === "desc") return <IconArrowDown size={14} aria-hidden />;
  return <IconSelector size={14} aria-hidden opacity={0.5} />;
}

function HeaderCell<T>({ header }: { header: Header<T, unknown> }) {
  if (header.isPlaceholder) return <Table.Th />;
  const content = flexRender(header.column.columnDef.header, header.getContext());
  const width = header.column.columnDef.meta?.width;
  if (!header.column.getCanSort()) {
    return (
      <Table.Th className={edgeClass(header)} style={width ? { width } : undefined}>
        {content}
      </Table.Th>
    );
  }
  const direction = header.column.getIsSorted();
  return (
    <Table.Th
      className={edgeClass(header)}
      style={width ? { width } : undefined}
      aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}
    >
      <button type="button" className={classes.sortButton} onClick={header.column.getToggleSortingHandler()}>
        {content}
        <SortIcon direction={direction} />
      </button>
    </Table.Th>
  );
}

interface BodyRowProps<T> {
  row: Row<T>;
  /** Not read directly: re-renders the memoised row when these change. */
  selected: boolean;
  columns: unknown;
  onRowClick?: (row: T) => void;
  measure?: (node: HTMLTableRowElement | null) => void;
  index?: number;
}

function BodyRowInner<T>({ row, selected, onRowClick, measure, index }: BodyRowProps<T>) {
  return (
    <Table.Tr
      ref={measure}
      data-index={index}
      className={onRowClick ? classes.clickable : undefined}
      bg={selected ? "var(--mantine-color-navy-0)" : undefined}
      onClick={onRowClick ? () => onRowClick(row.original) : undefined}
    >
      {row.getVisibleCells().map((cell) => (
        <Table.Td key={cell.id} className={cellClass(cell)}>
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </Table.Td>
      ))}
    </Table.Tr>
  );
}

const BodyRow = memo(BodyRowInner) as typeof BodyRowInner;

function useSelectionColumn<T>(enabled: boolean): ColumnDef<T> | null {
  const t = useTranslations("ui.table");
  return useMemo<ColumnDef<T> | null>(
    () =>
      enabled
        ? {
            id: "__select",
            enableSorting: false,
            meta: { width: 44 },
            header: ({ table }) => (
              <Checkbox
                size="xs"
                aria-label={t("selectAll")}
                checked={table.getIsAllPageRowsSelected()}
                indeterminate={table.getIsSomePageRowsSelected()}
                onChange={table.getToggleAllPageRowsSelectedHandler()}
              />
            ),
            cell: ({ row }) => (
              <Checkbox
                size="xs"
                aria-label={t("selectRow")}
                checked={row.getIsSelected()}
                disabled={!row.getCanSelect()}
                onChange={row.getToggleSelectedHandler()}
                onClick={(e) => e.stopPropagation()}
              />
            ),
          }
        : null,
    [enabled, t],
  );
}

export function DataTable<T>({
  label,
  data,
  columns,
  getRowId,
  sorting: sortingProp,
  onSortingChange,
  rowSelection,
  onRowSelectionChange,
  selectionActions,
  pagination,
  loading = false,
  fetching = false,
  empty,
  virtualize = false,
  maxHeight,
  estimateRowHeight = DEFAULT_ROW_HEIGHT,
  onRowClick,
}: DataTableProps<T>) {
  const t = useTranslations("ui.table");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [localSorting, setLocalSorting] = useState<SortingState>([]);
  const sorting = sortingProp ?? localSorting;

  const selectable = onRowSelectionChange !== undefined;
  const selectionColumn = useSelectionColumn<T>(selectable);
  const allColumns = useMemo(() => (selectionColumn ? [selectionColumn, ...columns] : columns), [selectionColumn, columns]);

  const state = useMemo<Partial<TableState>>(
    () => (rowSelection ? { sorting, rowSelection } : { sorting }),
    [sorting, rowSelection],
  );

  // The table instance is mutable, so memoised rows take `selected` and `columns` as explicit props.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns: allColumns,
    getRowId,
    state,
    onSortingChange: onSortingChange ?? setLocalSorting,
    onRowSelectionChange,
    enableRowSelection: selectable,
    manualSorting: pagination !== undefined,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: pagination ? undefined : getSortedRowModel(),
  });

  const rows = table.getRowModel().rows;
  const height = maxHeight ?? (virtualize ? DEFAULT_VIRTUAL_HEIGHT : undefined);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => estimateRowHeight,
    overscan: OVERSCAN,
    enabled: virtualize,
    // The viewport is known before it is measured, so the first rows render on the server too.
    initialRect: { width: 0, height: height ?? DEFAULT_VIRTUAL_HEIGHT },
  });

  const hasFooter = useMemo(() => allColumns.some((c) => c.footer !== undefined), [allColumns]);
  const selectedIds = useMemo(() => Object.keys(rowSelection ?? {}).filter((id) => rowSelection?.[id]), [rowSelection]);
  const columnCount = allColumns.length;

  const body = (() => {
    if (loading) {
      return Array.from({ length: Math.min(pagination?.pageSize ?? SKELETON_ROWS, SKELETON_ROWS) }, (_, i) => (
        <Table.Tr key={`skeleton-${i}`}>
          {Array.from({ length: columnCount }, (__, j) => (
            <Table.Td key={j}>
              <Skeleton height={12} radius="sm" />
            </Table.Td>
          ))}
        </Table.Tr>
      ));
    }
    if (rows.length === 0) {
      return (
        <Table.Tr>
          <Table.Td colSpan={columnCount}>
            {empty ?? (
              <Text size="sm" c="dimmed" ta="center" py="xl">
                {t("empty")}
              </Text>
            )}
          </Table.Td>
        </Table.Tr>
      );
    }
    if (!virtualize) {
      return rows.map((row) => (
        <BodyRow key={row.id} row={row} selected={row.getIsSelected()} columns={allColumns} onRowClick={onRowClick} />
      ));
    }
    const items = virtualizer.getVirtualItems();
    const top = items[0]?.start ?? 0;
    const bottom = virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0);
    return (
      <>
        {top > 0 && <tr aria-hidden style={{ height: top }} />}
        {items.map((item) => {
          const row = rows[item.index]!;
          return (
            <BodyRow
              key={row.id}
              row={row}
              index={item.index}
              measure={virtualizer.measureElement}
              selected={row.getIsSelected()}
              columns={allColumns}
              onRowClick={onRowClick}
            />
          );
        })}
        {bottom > 0 && <tr aria-hidden style={{ height: bottom }} />}
      </>
    );
  })();

  return (
    <div className={`${classes.wrapper} ${fetching ? classes.fetching : ""}`} aria-busy={loading || fetching}>
      {selectable && selectedIds.length > 0 && selectionActions && (
        <div className={classes.selectionBar} data-no-print>
          <span>{t("selected", { count: selectedIds.length })}</span>
          {selectionActions(selectedIds)}
        </div>
      )}
      <div ref={scrollRef} className={classes.scroll} style={height ? { maxHeight: height } : undefined}>
        <Table className={classes.table} aria-label={label} stickyHeader={height !== undefined} highlightOnHover verticalSpacing="sm" horizontalSpacing="lg">
          <Table.Thead>
            {table.getHeaderGroups().map((group) => (
              <Table.Tr key={group.id}>
                {group.headers.map((header) => (
                  <HeaderCell key={header.id} header={header} />
                ))}
              </Table.Tr>
            ))}
          </Table.Thead>
          <Table.Tbody>{body}</Table.Tbody>
          {hasFooter && !loading && rows.length > 0 && (
            <Table.Tfoot>
              {table.getFooterGroups().map((group) => (
                <Table.Tr key={group.id}>
                  {group.headers.map((header) => (
                    <Table.Td key={header.id} className={edgeClass(header)}>
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.footer, header.getContext())}
                    </Table.Td>
                  ))}
                </Table.Tr>
              ))}
            </Table.Tfoot>
          )}
        </Table>
      </div>
      {pagination && <TablePagination {...pagination} />}
    </div>
  );
}
