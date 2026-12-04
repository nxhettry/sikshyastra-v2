"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Loader2, Plus, RefreshCw } from "lucide-react";
import { AdminLayout } from "../../AdminLayout";
import { Button } from "@/components/ui/button";
import { DualDateRangeInput } from "@/components/DualDateRangeInput";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useExpenseEntries, useVendors } from "@/hooks/general-ledger/use-general-ledger";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { bsSuffix } from "@/lib/bs-format";

const fmt = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (iso: string) => {
  try {
    return `${new Date(iso).toLocaleDateString()}${bsSuffix(iso)}`;
  } catch {
    return iso;
  }
};

export default function ExpenseEntriesPage() {
  const router = useRouter();
  const [vendorId, setVendorId] = useState<string>("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const vendorsQuery = useVendors({ activeOnly: true });
  const entriesQuery = useExpenseEntries({
    vendorId: vendorId === "ALL" ? undefined : vendorId,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const vendors = vendorsQuery.data ?? [];
  const entries = entriesQuery.data ?? [];

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Expense Entries</h1>
            <p className="text-sm text-gray-500">
              Standalone school expenses — one or more expense heads, an
              optional party, and VAT — all posted to the general ledger.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => entriesQuery.refetch()}
              disabled={entriesQuery.isFetching}
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${entriesQuery.isFetching ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Link href="/admin/accounting/expenses/new">
              <Button size="sm">
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                New Expense Entry
              </Button>
            </Link>
          </div>
        </div>

        <Card>
          <CardContent className="flex flex-wrap items-end gap-3 p-4">
            <div>
              <Label className="text-xs">Vendor</Label>
              <Select value={vendorId} onValueChange={setVendorId}>
                <SelectTrigger className="w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All / no party</SelectItem>
                  {vendors.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DualDateRangeInput
              from={fromDate}
              to={toDate}
              onChangeFrom={setFromDate}
              onChangeTo={setToDate}
              className="min-w-[280px]"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">All expense entries</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {entriesQuery.isLoading ? (
              <div className="flex items-center justify-center p-8 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading...
              </div>
            ) : entries.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-10 text-center text-gray-500">
                <FileText className="h-8 w-8 text-gray-300" />
                No expense entries yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2">Entry #</th>
                      <th className="px-3 py-2">Party</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">VAT</th>
                      <th className="px-3 py-2">Mode</th>
                      <th className="px-3 py-2 text-right">Total</th>
                      <th className="px-3 py-2">Voucher</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr
                        key={entry.id}
                        onClick={() => router.push(`/admin/accounting/expenses/${entry.id}`)}
                        className="cursor-pointer border-b last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                      >
                        <td className="px-3 py-2">
                          <Link
                            href={`/admin/accounting/expenses/${entry.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-medium hover:underline"
                          >
                            {entry.entryNumber}
                          </Link>
                        </td>
                        <td className="px-3 py-2">{entry.vendor?.name ?? "—"}</td>
                        <td className="px-3 py-2">{formatDate(entry.entryDate)}</td>
                        <td className="px-3 py-2">
                          {entry.isVatBill ? (
                            <Badge variant="secondary">{entry.vatRate}%</Badge>
                          ) : (
                            <Badge variant="outline">No VAT</Badge>
                          )}
                        </td>
                        <td className="px-3 py-2">{entry.paymentMode}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">
                          {fmt(entry.totalAmount)}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-gray-500">
                          {entry.journalEntry?.voucherNumber ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
