"use client";

import { useState } from "react";
import { Loader2, RefreshCw, Scale } from "lucide-react";
import { AdminLayout } from "../../AdminLayout";
import { Button } from "@/components/ui/button";
import { DualDateInput } from "@/components/DualDateInput";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useBalanceSheet } from "@/hooks/general-ledger/use-general-ledger";
import type { BalanceSheetLine } from "@/service/general-ledger/types";

const fmt = (n: number) =>
  n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

function Section({
  title,
  lines,
  total,
  totalLabel,
  tint,
}: {
  title: string;
  lines: BalanceSheetLine[];
  total: number;
  totalLabel: string;
  tint: "blue" | "red" | "purple";
}) {
  const tintClass =
    tint === "blue"
      ? "bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
      : tint === "red"
        ? "bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300"
        : "bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {lines.length === 0 ? (
          <div className="p-6 text-center text-sm text-gray-500">
            No balances.
          </div>
        ) : (
          <table className="w-full text-sm">
            <tbody>
              {lines.map((row) => (
                <tr key={row.id} className="border-t">
                  <td className="px-4 py-2 font-mono text-xs text-gray-500">
                    {row.code}
                  </td>
                  <td className="px-4 py-2">{row.name}</td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {fmt(row.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className={`border-t font-semibold ${tintClass}`}>
                <td className="px-4 py-2" colSpan={2}>
                  {totalLabel}
                </td>
                <td className="px-4 py-2 text-right tabular-nums">
                  {fmt(total)}
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

export default function BalanceSheetPage() {
  const [asOf, setAsOf] = useState("");
  const { data, isLoading, isFetching, refetch } = useBalanceSheet(asOf || undefined);

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Balance Sheet</h1>
            <p className="text-muted-foreground">
              Snapshot of assets, liabilities, and equity.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filters</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            <div>
              <Label className="mb-1 block text-xs text-gray-500">
                As of date
              </Label>
              <DualDateInput value={asOf} onChange={setAsOf} allowClear={false} />
            </div>
            {data && (
              <Badge
                variant={data.isBalanced ? "secondary" : "destructive"}
                className="mb-1"
              >
                {data.isBalanced ? "Balanced" : "Out of balance"}
              </Badge>
            )}
          </CardContent>
        </Card>

        {isLoading ? (
          <Card>
            <CardContent className="flex items-center justify-center p-12 text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Computing balance sheet...
            </CardContent>
          </Card>
        ) : !data ||
          (data.assets.length === 0 &&
            data.liabilities.length === 0 &&
            data.equity.length === 0) ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-2 p-12 text-center text-gray-500">
              <Scale className="h-10 w-10 text-gray-300" />
              <p className="font-medium">Nothing to show</p>
              <p className="text-sm">
                Once you post journal entries, balances will appear here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Section
                title="Assets"
                lines={data.assets}
                total={data.totalAssets}
                totalLabel="Total Assets"
                tint="blue"
              />
              <div className="space-y-6">
                <Section
                  title="Liabilities"
                  lines={data.liabilities}
                  total={data.totalLiabilities}
                  totalLabel="Total Liabilities"
                  tint="red"
                />
                <Section
                  title="Equity"
                  lines={data.equity}
                  total={data.totalEquity}
                  totalLabel="Total Equity"
                  tint="purple"
                />
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <tbody>
                    <tr className="border-t">
                      <td className="px-4 py-3 font-medium">Total Assets</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {fmt(data.totalAssets)}
                      </td>
                    </tr>
                    <tr className="border-t">
                      <td className="px-4 py-3 font-medium">
                        Total Liabilities + Equity
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {fmt(data.totalLiabilitiesAndEquity)}
                      </td>
                    </tr>
                    <tr
                      className={`border-t font-semibold ${
                        data.isBalanced
                          ? "bg-green-50 dark:bg-green-900/30"
                          : "bg-red-50 dark:bg-red-900/30"
                      }`}
                    >
                      <td className="px-4 py-3">
                        {data.isBalanced ? "Balanced" : "Difference"}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {fmt(
                          Math.abs(
                            data.totalAssets - data.totalLiabilitiesAndEquity,
                          ),
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
