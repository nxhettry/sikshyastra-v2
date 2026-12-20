"use client";

import { Text } from "@mantine/core";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { BsDateText, Money, StatusBadge } from "@/components/ui";
import { moneySortingFn } from "@/components/ui/data-table/sorting";
import type { FeeRow } from "./sample-data";

const col = createColumnHelper<FeeRow>();

export interface FeeTotals {
  count: number;
  assessed: string;
  collected: string;
  balance: string;
}

const moneyCell = (value: string) => <Money value={value} />;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const useFeeColumns = (totals: FeeTotals | null): ColumnDef<FeeRow, any>[] => {
  const t = useTranslations("kit");
  const tt = useTranslations("ui.table");
  return useMemo(
    () => [
      col.accessor("id", { header: t("studentId"), meta: { mono: true, width: 140 }, footer: totals ? () => `${tt("total")} · ${totals.count}` : undefined }),
      col.accessor("name", {
        header: t("student"),
        cell: (info) => (
          <Text inherit fw={600}>
            {info.getValue()}
          </Text>
        ),
      }),
      col.accessor("dueOn", { header: t("dueDate"), cell: (info) => <BsDateText day={info.getValue()} /> }),
      col.accessor("status", { header: t("status"), enableSorting: false, cell: (info) => <StatusBadge status={info.getValue()} /> }),
      col.accessor("assessed", {
        header: t("assessed"),
        meta: { align: "right" },
        sortingFn: moneySortingFn,
        cell: (info) => moneyCell(info.getValue()),
        footer: totals ? () => moneyCell(totals.assessed) : undefined,
      }),
      col.accessor("collected", {
        header: t("collected"),
        meta: { align: "right" },
        sortingFn: moneySortingFn,
        cell: (info) => moneyCell(info.getValue()),
        footer: totals ? () => moneyCell(totals.collected) : undefined,
      }),
      col.accessor("balance", {
        header: t("balance"),
        meta: { align: "right" },
        sortingFn: moneySortingFn,
        cell: (info) => moneyCell(info.getValue()),
        footer: totals ? () => moneyCell(totals.balance) : undefined,
      }),
    ],
    [t, tt, totals],
  );
};
