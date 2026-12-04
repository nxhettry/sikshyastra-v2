"use client";

import { use } from "react";
import Link from "next/link";
import { ChevronLeft, FileText, Loader2, Printer } from "lucide-react";
import { AdminLayout } from "../../../AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useExpenseEntry } from "@/hooks/general-ledger/use-general-ledger";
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

export default function ExpenseEntryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const entryQuery = useExpenseEntry(id);
  const entry = entryQuery.data;

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="mx-auto max-w-4xl space-y-4 p-4 md:p-6">
        <div className="flex items-center justify-between print:hidden">
          <Link
            href="/admin/accounting/expenses"
            className="flex items-center gap-1 text-sm text-gray-500 hover:underline"
          >
            <ChevronLeft className="h-4 w-4" />
            Expense Entries
          </Link>
          {entry && (
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="mr-1.5 h-3.5 w-3.5" />
              Print
            </Button>
          )}
        </div>

        {entryQuery.isLoading ? (
          <div className="flex items-center justify-center p-16 text-gray-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading...
          </div>
        ) : !entry ? (
          <div className="p-16 text-center text-gray-500">Expense entry not found.</div>
        ) : (
          <>
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-lg">
                      Expense Entry {entry.entryNumber}
                    </CardTitle>
                    <p className="text-sm text-gray-500">
                      {entry.vendor?.name ?? "No party"} · {formatDate(entry.entryDate)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant="secondary">{entry.paymentMode}</Badge>
                    {entry.journalEntry && (
                      <span className="font-mono text-xs text-gray-500">
                        {entry.journalEntry.voucherNumber}
                      </span>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                <div>
                  <div className="text-xs text-gray-500">Subtotal</div>
                  <div className="tabular-nums">{fmt(entry.subTotal)}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">
                    VAT {entry.isVatBill ? `(${entry.vatRate}%)` : ""}
                  </div>
                  <div className="tabular-nums">
                    {entry.isVatBill ? fmt(entry.vatAmount) : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Total</div>
                  <div className="tabular-nums font-medium">{fmt(entry.totalAmount)}</div>
                </div>
                {entry.reference && (
                  <div>
                    <div className="text-xs text-gray-500">Reference</div>
                    <div>{entry.reference}</div>
                  </div>
                )}
              </CardContent>
            </Card>

            {entry.attachmentUrl && (
              <Card className="print:hidden">
                <CardHeader>
                  <CardTitle className="text-base">Attachment</CardTitle>
                </CardHeader>
                <CardContent>
                  <a
                    href={entry.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-md border p-3 text-sm hover:underline"
                  >
                    <FileText className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="truncate">{entry.attachmentName || "Attachment"}</span>
                    {entry.attachmentSize != null && (
                      <span className="shrink-0 text-xs text-gray-400">
                        {formatBytes(entry.attachmentSize)}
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
                        <th className="px-3 py-2">Expense head</th>
                        <th className="px-3 py-2">Description</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entry.lines.map((line) => (
                        <tr key={line.id} className="border-b last:border-0">
                          <td className="px-3 py-2">
                            {line.account ? `${line.account.code} — ${line.account.name}` : "—"}
                          </td>
                          <td className="px-3 py-2 text-gray-500">
                            {line.description || "—"}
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
