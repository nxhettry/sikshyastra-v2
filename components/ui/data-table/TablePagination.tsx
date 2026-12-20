"use client";

import { Group, Pagination, Select, Text } from "@mantine/core";
import { useTranslations } from "next-intl";
import { memo, useCallback, useMemo } from "react";
import { PAGE_SIZES, pageCount } from "@/lib/shared/pagination";
import classes from "./DataTable.module.css";

export interface TablePaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizes?: readonly number[];
}

export const TablePagination = memo(function TablePagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizes = PAGE_SIZES,
}: TablePaginationProps) {
  const t = useTranslations("ui.table");
  const sizeOptions = useMemo(() => pageSizes.map((s) => ({ value: String(s), label: String(s) })), [pageSizes]);
  const onSize = useCallback((value: string | null) => value && onPageSizeChange?.(Number(value)), [onPageSizeChange]);
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <Group justify="space-between" gap="md" className={classes.footerBar} data-no-print>
      <Group gap="md">
        <Text size="sm" c="dimmed" className="tabular">
          {t("showing", { from, to, total })}
        </Text>
        {onPageSizeChange && (
          <Group gap="xs">
            <Text size="sm" c="dimmed">
              {t("rowsPerPage")}
            </Text>
            <Select size="xs" w={80} data={sizeOptions} value={String(pageSize)} onChange={onSize} allowDeselect={false} aria-label={t("rowsPerPage")} />
          </Group>
        )}
      </Group>
      <Pagination size="sm" total={pageCount(total, pageSize)} value={page} onChange={onPageChange} withEdges />
    </Group>
  );
});
