"use client";

import { use } from "react";
import Link from "next/link";
import { ChevronLeft, FileText, Loader2, Printer } from "lucide-react";
import { AdminLayout } from "../../../AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { usePurchaseBill } from "@/hooks/general-ledger/use-general-ledger";
import { bsSuffix } from "@/lib/bs-format";

const fmt = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatBytes = (bytes = 0) => {
  if (bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (iso: string) => {
  try {
    return `${new Date(iso).toLocaleDateString()}${bsSuffix(iso)}`;
  } catch {
    return iso;
  }
};

export default function PurchaseBillDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const billQuery = usePurchaseBill(id);
  const bill = billQuery.data;

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="mx-auto max-w-4xl space-y-4 p-4 md:p-6">
        <div className="flex items-center justify-between print:hidden">
          <Link
            href="/admin/accounting/purchase-bills"
            className="flex items-center gap-1 text-sm text-gray-500 hover:underline"
          >
            <ChevronLeft className="h-4 w-4" />
            Purchase Bills
          </Link>
          {bill && (
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="mr-1.5 h-3.5 w-3.5" />
              Print
            </Button>
          )}
        </div>

        {billQuery.isLoading ? (
          <div className="flex items-center justify-center p-16 text-gray-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading...
          </div>
        ) : !bill ? (
          <div className="p-16 text-center text-gray-500">Purchase bill not found.</div>
        ) : (
          <>
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-lg">
                      Purchase Bill {bill.billNumber}
                    </CardTitle>
                    <p className="text-sm text-gray-500">
                      {bill.vendor?.name} · {formatDate(bill.billDate)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant="secondary">{bill.paymentMode}</Badge>
                    {bill.journalEntry && (
                      <span className="font-mono text-xs text-gray-500">
                        {bill.journalEntry.voucherNumber}
                      </span>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                <div>
                  <div className="text-xs text-gray-500">Subtotal</div>
                  <div className="tabular-nums">{fmt(bill.subTotal)}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">
                    VAT {bill.isVatBill ? `(${bill.vatRate}%)` : ""}
                  </div>
                  <div className="tabular-nums">
                    {bill.isVatBill ? fmt(bill.vatAmount) : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Total</div>
                  <div className="tabular-nums font-medium">{fmt(bill.totalAmount)}</div>
                </div>
                {bill.reference && (
                  <div>
                    <div className="text-xs text-gray-500">Reference</div>
                    <div>{bill.reference}</div>
                  </div>
                )}
              </CardContent>
            </Card>

            {bill.attachmentUrl && (
              <Card className="print:hidden">
                <CardHeader>
                  <CardTitle className="text-base">Attachment</CardTitle>
                </CardHeader>
                <CardContent>
                  <a
                    href={bill.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-md border p-3 text-sm hover:underline"
                  >
                    <FileText className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="truncate">{bill.attachmentName || "Attachment"}</span>
                    {bill.attachmentSize != null && (
                      <span className="shrink-0 text-xs text-gray-400">
                        {formatBytes(bill.attachmentSize)}
                      </span>
                    )}
                  </a>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Lines</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                      <tr>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2">Item / Account</th>
                        <th className="px-3 py-2">Batch</th>
                        <th className="px-3 py-2 text-right">Qty</th>
                        <th className="px-3 py-2 text-right">Unit cost</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bill.lines.map((line) => (
                        <tr key={line.id} className="border-b last:border-0">
                          <td className="px-3 py-2">
                            <Badge variant="outline" className="text-[10px]">
                              {line.lineType}
                            </Badge>
                          </td>
                          <td className="px-3 py-2">
                            {line.lineType === "INVENTORY"
                              ? `${line.item?.code ?? ""} — ${line.item?.name ?? ""}`
                              : line.account
                                ? `${line.account.code} — ${line.account.name}`
                                : "—"}
                            {line.description && (
                              <div className="text-xs text-gray-500">{line.description}</div>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs">
                            {line.batchNumber || "—"}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {line.quantity ?? "—"}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {line.lineType === "INVENTORY" ? fmt(line.unitCost) : "—"}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums font-medium">
                            {fmt(line.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
