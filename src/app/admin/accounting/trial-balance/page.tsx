"use client";

import { useState } from "react";
import { Loader2, RefreshCw, Scale } from "lucide-react";
import { AdminLayout } from "../../AdminLayout";
import { Button } from "@/components/ui/button";
import { DualDateInput } from "@/components/DualDateInput";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useTrialBalance } from "@/hooks/general-ledger/use-general-ledger";

const fmt = (n: number) =>
  n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function TrialBalancePage() {
  const [asOf, setAsOf] = useState("");
  const { data, isLoading, isFetching, refetch } = useTrialBalance(asOf || undefined);

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Trial Balance</h1>
            <p className="text-muted-foreground">
              All accounts with non-zero activity and their closing position.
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
              <DualDateInput
                value={asOf}
                onChange={setAsOf}
                allowClear={false}
              />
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

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center p-12 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Computing trial balance...
              </div>
            ) : !data || data.accounts.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 p-12 text-center text-gray-500">
                <Scale className="h-10 w-10 text-gray-300" />
                <p className="font-medium">No activity to show</p>
                <p className="text-sm">
                  Post some journal entries to populate the trial balance.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2 font-medium">Code</th>
                      <th className="px-3 py-2 font-medium">Account</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 text-right font-medium">
                        Debit
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Credit
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.accounts.map((row) => (
                      <tr
                        key={row.accountId}
                        className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                      >
                        <td className="px-3 py-2 font-mono text-xs text-gray-500">
                          {row.code}
                        </td>
                        <td className="px-3 py-2">{row.name}</td>
                        <td className="px-3 py-2 text-xs text-gray-500">
                          {row.type}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {row.closingDebit ? fmt(row.closingDebit) : ""}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {row.closingCredit ? fmt(row.closingCredit) : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t bg-gray-50 font-semibold dark:bg-gray-800/60">
                      <td className="px-3 py-2" colSpan={3}>
                        Totals
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {fmt(data.totalDebit)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {fmt(data.totalCredit)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
