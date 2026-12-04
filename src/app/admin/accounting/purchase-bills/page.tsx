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
import { usePurchaseBills, useVendors } from "@/hooks/general-ledger/use-general-ledger";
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

export default function PurchaseBillsPage() {
  const router = useRouter();
  const [vendorId, setVendorId] = useState<string>("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const vendorsQuery = useVendors({ activeOnly: true });
  const billsQuery = usePurchaseBills({
    vendorId: vendorId === "ALL" ? undefined : vendorId,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const vendors = vendorsQuery.data ?? [];
  const bills = billsQuery.data ?? [];

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Purchase Bills</h1>
            <p className="text-sm text-gray-500">
              Vendor purchases — inventory receipts, expenses, and VAT — all
              posted to the general ledger.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => billsQuery.refetch()}
              disabled={billsQuery.isFetching}
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${billsQuery.isFetching ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Link href="/admin/accounting/purchase-bills/new">
              <Button size="sm">
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                New Purchase Bill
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
                  <SelectItem value="ALL">All vendors</SelectItem>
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
            <CardTitle className="text-base">All purchase bills</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {billsQuery.isLoading ? (
              <div className="flex items-center justify-center p-8 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading...
              </div>
            ) : bills.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-10 text-center text-gray-500">
                <FileText className="h-8 w-8 text-gray-300" />
                No purchase bills yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2">Bill #</th>
                      <th className="px-3 py-2">Vendor</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">VAT</th>
                      <th className="px-3 py-2">Mode</th>
                      <th className="px-3 py-2 text-right">Total</th>
                      <th className="px-3 py-2">Voucher</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bills.map((bill) => (
                      <tr
                        key={bill.id}
                        onClick={() =>
                          router.push(`/admin/accounting/purchase-bills/${bill.id}`)
                        }
                        className="cursor-pointer border-b last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                      >
                        <td className="px-3 py-2">
                          <Link
                            href={`/admin/accounting/purchase-bills/${bill.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-medium hover:underline"
                          >
                            {bill.billNumber}
                          </Link>
                        </td>
                        <td className="px-3 py-2">{bill.vendor?.name ?? "—"}</td>
                        <td className="px-3 py-2">{formatDate(bill.billDate)}</td>
                        <td className="px-3 py-2">
                          {bill.isVatBill ? (
                            <Badge variant="secondary">{bill.vatRate}%</Badge>
                          ) : (
                            <Badge variant="outline">No VAT</Badge>
                          )}
                        </td>
                        <td className="px-3 py-2">{bill.paymentMode}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">
                          {fmt(bill.totalAmount)}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-gray-500">
                          {bill.journalEntry?.voucherNumber ?? "—"}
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
