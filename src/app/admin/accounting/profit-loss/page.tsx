"use client";

import { useState } from "react";
import { Loader2, RefreshCw, TrendingUp } from "lucide-react";
import { AdminLayout } from "../../AdminLayout";
import { Button } from "@/components/ui/button";
import { DualDateRangeInput } from "@/components/DualDateRangeInput";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useProfitLoss } from "@/hooks/general-ledger/use-general-ledger";

const fmt = (n: number) =>
  n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function ProfitLossPage() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const { data, isLoading, isFetching, refetch } = useProfitLoss({
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Income & Expense Statement
            </h1>
            <p className="text-muted-foreground">
              Surplus or deficit for the selected period.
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
            <CardTitle className="text-base">Period</CardTitle>
          </CardHeader>
          <CardContent>
            <DualDateRangeInput
              from={fromDate}
              to={toDate}
              onChangeFrom={setFromDate}
              onChangeTo={setToDate}
            />
          </CardContent>
        </Card>

        {isLoading ? (
          <Card>
            <CardContent className="flex items-center justify-center p-12 text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Computing P&L...
            </CardContent>
          </Card>
        ) : !data || (data.income.length === 0 && data.expenses.length === 0) ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-2 p-12 text-center text-gray-500">
              <TrendingUp className="h-10 w-10 text-gray-300" />
              <p className="font-medium">No activity in this period</p>
              <p className="text-sm">
                Post some income or expense entries to populate this report.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base text-green-700 dark:text-green-400">
                  Income
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <tbody>
                    {data.income.map((row) => (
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
                    <tr className="border-t bg-green-50 font-semibold dark:bg-green-900/30">
                      <td className="px-4 py-2" colSpan={2}>
                        Total Income
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {fmt(data.totalIncome)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base text-orange-700 dark:text-orange-400">
                  Expenses
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <tbody>
                    {data.expenses.map((row) => (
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
                    <tr className="border-t bg-orange-50 font-semibold dark:bg-orange-900/30">
                      <td className="px-4 py-2" colSpan={2}>
                        Total Expenses
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {fmt(data.totalExpenses)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <tbody>
                    <tr className="border-t">
                      <td className="px-4 py-3 font-medium">Total Income</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {fmt(data.totalIncome)}
                      </td>
                    </tr>
                    <tr className="border-t">
                      <td className="px-4 py-3 font-medium">Total Expenses</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {fmt(data.totalExpenses)}
                      </td>
                    </tr>
                    <tr
                      className={`border-t font-semibold ${
                        data.netProfit >= 0
                          ? "bg-green-50 dark:bg-green-900/30"
                          : "bg-red-50 dark:bg-red-900/30"
                      }`}
                    >
                      <td className="px-4 py-3">
                        {data.netProfit >= 0
                          ? "Net Surplus"
                          : "Net Deficit"}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {fmt(Math.abs(data.netProfit))}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
