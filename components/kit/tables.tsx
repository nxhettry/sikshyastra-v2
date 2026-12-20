"use client";

import { Button } from "@mantine/core";
import { IconListDetails, IconMessage, IconReceipt } from "@tabler/icons-react";
import type { RowSelectionState } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useCallback, useMemo, useState } from "react";
import { DataTable, SearchInput, SectionCard } from "@/components/ui";
import { useListState } from "@/lib/client/hooks/use-list-state";
import { sumMoney, toPaisa } from "@/lib/shared/money";
import { parseSort } from "@/lib/shared/pagination";
import { type FeeTotals, useFeeColumns } from "./fee-columns";
import { FEE_ROWS, type FeeRow, makeLongList } from "./sample-data";

const getRowId = (row: FeeRow) => row.id;

const totalsOf = (rows: readonly FeeRow[]): FeeTotals => ({
  count: rows.length,
  assessed: sumMoney(rows.map((r) => r.assessed)),
  collected: sumMoney(rows.map((r) => r.collected)),
  balance: sumMoney(rows.map((r) => r.balance)),
});

const matches = (row: FeeRow, q: string) => {
  const needle = q.toLowerCase();
  return row.name.toLowerCase().includes(needle) || row.id.toLowerCase().includes(needle);
};

export function FeeRegisterSection() {
  const t = useTranslations("kit");
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState<RowSelectionState>({});

  const rows = useMemo(() => (search ? FEE_ROWS.filter((r) => matches(r, search)) : FEE_ROWS), [search]);
  const totals = useMemo(() => totalsOf(rows), [rows]);
  const columns = useFeeColumns(totals);

  const bulkActions = useCallback(
    () => (
      <Button size="compact-sm" variant="white" leftSection={<IconMessage size={14} />}>
        SMS
      </Button>
    ),
    [],
  );

  return (
    <SectionCard
      title={t("feeRegister")}
      icon={<IconReceipt size={18} />}
      description={t("feeRegisterHint", { count: FEE_ROWS.length })}
      aside={<SearchInput value={search} onSearch={setSearch} placeholder={t("filterStudents")} w={260} />}
      flush
    >
      <DataTable
        label={t("feeRegister")}
        data={rows}
        columns={columns}
        getRowId={getRowId}
        rowSelection={selection}
        onRowSelectionChange={setSelection}
        selectionActions={bulkActions}
      />
    </SectionCard>
  );
}

const LONG_LIST = makeLongList(1000);

/** Sorts and pages in memory exactly as a list endpoint would, so the table runs in server mode. */
const serverPage = (rows: readonly FeeRow[], params: { page: number; pageSize: number; sort?: string; q?: string }) => {
  const filtered = params.q ? rows.filter((r) => matches(r, params.q!)) : rows;
  const [sort] = parseSort(params.sort) ?? [];
  const sorted = sort
    ? [...filtered].sort((a, b) => {
        const key = sort.field as keyof FeeRow;
        const [x, y] = [a[key], b[key]];
        const cmp = ["assessed", "collected", "balance"].includes(key) ? Number(toPaisa(x) - toPaisa(y)) : x.localeCompare(y);
        return sort.direction === "asc" ? cmp : -cmp;
      })
    : filtered;
  const start = (params.page - 1) * params.pageSize;
  return { rows: sorted.slice(start, start + params.pageSize), total: filtered.length };
};

export function LongListSection() {
  const t = useTranslations("kit");
  const list = useListState({ pageSize: 100 });
  const page = useMemo(() => serverPage(LONG_LIST, list.params), [list.params]);
  const columns = useFeeColumns(null);

  return (
    <SectionCard
      title={t("longList")}
      icon={<IconListDetails size={18} />}
      description={t("longListHint", { count: LONG_LIST.length })}
      aside={<SearchInput value={list.search} onSearch={list.setSearch} placeholder={t("filterStudents")} w={260} />}
      flush
    >
      <DataTable
        label={t("longList")}
        data={page.rows}
        columns={columns}
        getRowId={getRowId}
        sorting={list.sorting}
        onSortingChange={list.setSorting}
        virtualize
        maxHeight={420}
        pagination={{
          page: list.page,
          pageSize: list.pageSize,
          total: page.total,
          onPageChange: list.setPage,
          onPageSizeChange: list.setPageSize,
        }}
      />
    </SectionCard>
  );
}
