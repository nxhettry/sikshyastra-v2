"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import { AdminLayout } from "../../../AdminLayout";
import { Button } from "@/components/ui/button";
import { DualDateRangeInput } from "@/components/DualDateRangeInput";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  useAccount,
  useAccountLedger,
} from "@/hooks/general-ledger/use-general-ledger";
import { bsSuffix } from "@/lib/bs-format";

const fmt = (n: number) =>
  n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDate = (iso: string) => {
  try {
    return `${new Date(iso).toLocaleDateString()}${bsSuffix(iso)}`;
  } catch {
    return iso;
  }
};

export default function AccountLedgerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const accountQuery = useAccount(id);
  const ledgerQuery = useAccountLedger(id, {
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const account = accountQuery.data;
  const ledger = ledgerQuery.data;

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              href="/admin/accounting/accounts"
              className="mb-2 inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              Back to Chart of Accounts
            </Link>
            <h1 className="text-3xl font-bold tracking-tight">
              {account ? (
                <>
                  <span className="font-mono text-gray-500">{account.code}</span>{" "}
                  — {account.name}
                </>
              ) : (
                "Account Ledger"
              )}
            </h1>
            {account?.nameNp && (
              <p className="text-muted-foreground">{account.nameNp}</p>
            )}
          </div>
          <Button
            variant="outline"
            onClick={() => ledgerQuery.refetch()}
            disabled={ledgerQuery.isFetching}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${ledgerQuery.isFetching ? "animate-spin" : ""}`}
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

        <Card>
          <CardContent className="p-0">
            {accountQuery.isLoading || ledgerQuery.isLoading ? (
              <div className="flex items-center justify-center p-12 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading ledger...
              </div>
            ) : !ledger ? (
              <div className="p-12 text-center text-gray-500">
                Account not found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2 font-medium">Date</th>
                      <th className="px-3 py-2 font-medium">Voucher</th>
                      <th className="px-3 py-2 font-medium">Description</th>
                      <th className="px-3 py-2 text-right font-medium">Debit</th>
                      <th className="px-3 py-2 text-right font-medium">
                        Credit
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Balance
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b bg-gray-50/60 italic text-gray-500 dark:bg-gray-800/60">
                      <td className="px-3 py-2" colSpan={5}>
                        Opening Balance
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {fmt(ledger.account.openingBalance)}
                      </td>
                    </tr>
                    {ledger.entries.length === 0 ? (
                      <tr>
                        <td
                          className="px-3 py-6 text-center text-gray-500"
                          colSpan={6}
                        >
                          No entries in this period.
                        </td>
                      </tr>
                    ) : (
                      ledger.entries.map((entry, idx) => (
                        <tr
                          key={`${entry.voucherNumber}-${idx}`}
                          className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                        >
                          <td className="px-3 py-2">{formatDate(entry.date)}</td>
                          <td className="px-3 py-2 font-mono text-xs">
                            {entry.voucherNumber}
                          </td>
                          <td className="px-3 py-2 text-gray-600">
                            {entry.description || "—"}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {entry.debit ? fmt(entry.debit) : ""}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {entry.credit ? fmt(entry.credit) : ""}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {fmt(entry.balance)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="border-t bg-gray-50 font-semibold dark:bg-gray-800/60">
                      <td className="px-3 py-2" colSpan={5}>
                        Closing Balance
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {fmt(ledger.closingBalance)}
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
