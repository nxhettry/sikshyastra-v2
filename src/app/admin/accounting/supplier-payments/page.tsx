"use client";

import { useMemo, useState } from "react";
import { Loader2, RefreshCw, Wallet } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "../../AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DualDateInput } from "@/components/DualDateInput";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useAccounts,
  usePartyLedger,
  usePayVendor,
  useVendorBalance,
  useVendors,
} from "@/hooks/general-ledger/use-general-ledger";
import type { VendorBillBalance } from "@/service/general-ledger/types";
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

const STATUS_VARIANT: Record<VendorBillBalance["status"], "secondary" | "outline" | "destructive"> = {
  PAID: "secondary",
  PARTIAL: "outline",
  UNPAID: "destructive",
};

const AUTO_TARGET = "__auto__";

export default function SupplierPaymentsPage() {
  const [vendorId, setVendorId] = useState("");

  const vendorsQuery = useVendors({ activeOnly: true });
  const vendorBalanceQuery = useVendorBalance(vendorId || undefined);
  const accountsQuery = useAccounts({ activeOnly: true, flat: true });
  const ledgerQuery = usePartyLedger("VENDOR", vendorId || undefined);
  const payVendor = usePayVendor();

  const vendors = vendorsQuery.data ?? [];
  const bills = vendorBalanceQuery.data?.bills ?? [];
  const accounts = accountsQuery.data ?? [];

  const cashBankAccounts = useMemo(
    () => accounts.filter((a) => a.subType === "CASH" || a.subType === "BANK"),
    [accounts],
  );

  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<string>(AUTO_TARGET);
  const [payAmount, setPayAmount] = useState("");
  const [payBankAccountId, setPayBankAccountId] = useState("");
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payReference, setPayReference] = useState("");
  const [payMemo, setPayMemo] = useState("");

  const openPayDialog = (bill?: VendorBillBalance) => {
    setPayTarget(bill ? `${bill.billType}:${bill.billId}` : AUTO_TARGET);
    setPayAmount(bill ? String(bill.due) : "");
    setPayBankAccountId("");
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayReference("");
    setPayMemo("");
    setPayDialogOpen(true);
  };

  const submitPayment = async () => {
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      toast.error("Amount must be positive");
      return;
    }
    if (!payBankAccountId) {
      toast.error("Pick the cash or bank account paying out");
      return;
    }
    const [targetBillType, targetBillId] =
      payTarget === AUTO_TARGET ? [undefined, undefined] : payTarget.split(":");

    try {
      await payVendor.mutateAsync({
        vendorId,
        bankAccountId: payBankAccountId,
        amount: amt,
        targetBillType: targetBillType as "PURCHASE_BILL" | "EXPENSE_ENTRY" | undefined,
        targetBillId,
        date: payDate ? new Date(payDate).toISOString() : undefined,
        reference: payReference.trim() || undefined,
        memo: payMemo.trim() || undefined,
      });
      toast.success("Payment posted");
      setPayDialogOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post payment");
    }
  };

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Supplier Payments</h1>
            <p className="text-sm text-gray-500">
              Pick a vendor to see open bills and pay against them, oldest
              unpaid first or a specific bill.
            </p>
          </div>
          {vendorId && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                vendorBalanceQuery.refetch();
                ledgerQuery.refetch();
              }}
              disabled={vendorBalanceQuery.isFetching || ledgerQuery.isFetching}
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${
                  vendorBalanceQuery.isFetching || ledgerQuery.isFetching ? "animate-spin" : ""
                }`}
              />
              Refresh
            </Button>
          )}
        </div>

        <Card>
          <CardContent className="flex flex-wrap items-end gap-3 p-4">
            <div className="min-w-[240px]">
              <Label className="text-xs">Vendor</Label>
              <Select value={vendorId} onValueChange={setVendorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select vendor" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {vendorId && (
              <Button size="sm" onClick={() => openPayDialog()}>
                <Wallet className="mr-1.5 h-3.5 w-3.5" />
                Record payment
              </Button>
            )}
          </CardContent>
        </Card>

        {!vendorId ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 p-12 text-center text-gray-500">
              <Wallet className="h-8 w-8 text-gray-300" />
              Select a vendor to see their bills and payment history.
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Card>
                <CardContent className="p-4">
                  <div className="text-xs text-gray-500">Total billed</div>
                  <div className="mt-1 text-lg font-semibold tabular-nums">
                    {fmt(vendorBalanceQuery.data?.totalBilled ?? 0)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-xs text-gray-500">Total paid</div>
                  <div className="mt-1 text-lg font-semibold tabular-nums">
                    {fmt(vendorBalanceQuery.data?.totalPaid ?? 0)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-xs text-gray-500">Total due</div>
                  <div className="mt-1 text-lg font-semibold tabular-nums">
                    {fmt(vendorBalanceQuery.data?.totalDue ?? 0)}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Open bills</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {vendorBalanceQuery.isLoading ? (
                  <div className="flex items-center justify-center p-8 text-gray-500">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Loading...
                  </div>
                ) : bills.length === 0 ? (
                  <div className="p-8 text-center text-sm text-gray-500">
                    No credit bills for this vendor.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                        <tr>
                          <th className="px-3 py-2">Bill</th>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2 text-right">Total</th>
                          <th className="px-3 py-2 text-right">Paid</th>
                          <th className="px-3 py-2 text-right">Due</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2" />
                        </tr>
                      </thead>
                      <tbody>
                        {bills.map((bill) => (
                          <tr key={`${bill.billType}:${bill.billId}`} className="border-b last:border-0">
                            <td className="px-3 py-2 font-medium">{bill.label}</td>
                            <td className="px-3 py-2">{formatDate(bill.date)}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{fmt(bill.total)}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{fmt(bill.paid)}</td>
                            <td className="px-3 py-2 text-right tabular-nums font-medium">
                              {fmt(bill.due)}
                            </td>
                            <td className="px-3 py-2">
                              <Badge variant={STATUS_VARIANT[bill.status]}>{bill.status}</Badge>
                            </td>
                            <td className="px-3 py-2 text-right">
                              {bill.status !== "PAID" && (
                                <Button size="sm" variant="outline" onClick={() => openPayDialog(bill)}>
                                  Pay
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Payment history</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {ledgerQuery.isLoading ? (
                  <div className="flex items-center justify-center p-8 text-gray-500">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Loading...
                  </div>
                ) : !ledgerQuery.data || ledgerQuery.data.entries.length === 0 ? (
                  <div className="p-8 text-center text-sm text-gray-500">No ledger activity yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                        <tr>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2">Voucher</th>
                          <th className="px-3 py-2">Description</th>
                          <th className="px-3 py-2 text-right">Debit</th>
                          <th className="px-3 py-2 text-right">Credit</th>
                          <th className="px-3 py-2 text-right">Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ledgerQuery.data.entries.map((entry, idx) => (
                          <tr key={idx} className="border-b last:border-0">
                            <td className="px-3 py-2">{formatDate(entry.date)}</td>
                            <td className="px-3 py-2 font-mono text-xs">
                              {entry.voucherNumber} ({entry.voucherType})
                            </td>
                            <td className="px-3 py-2">{entry.description ?? "—"}</td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {entry.debit ? fmt(entry.debit) : "—"}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {entry.credit ? fmt(entry.credit) : "—"}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums font-medium">
                              {fmt(entry.balance)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <Dialog open={payDialogOpen} onOpenChange={setPayDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pay vendor</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Applies to</Label>
              <Select value={payTarget} onValueChange={setPayTarget}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={AUTO_TARGET}>Auto-apply (oldest unpaid first)</SelectItem>
                  {bills
                    .filter((b) => b.status !== "PAID")
                    .map((b) => (
                      <SelectItem key={`${b.billType}:${b.billId}`} value={`${b.billType}:${b.billId}`}>
                        {b.label} — due {fmt(b.due)}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Amount</Label>
              <Input type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Pay from</Label>
              <Select value={payBankAccountId} onValueChange={setPayBankAccountId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select cash/bank account" />
                </SelectTrigger>
                <SelectContent>
                  {cashBankAccounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.code} — {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Date</Label>
              <DualDateInput value={payDate} onChange={setPayDate} allowClear={false} />
            </div>
            <div>
              <Label className="text-xs">Reference (optional)</Label>
              <Input value={payReference} onChange={(e) => setPayReference(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Memo (optional)</Label>
              <Textarea rows={2} value={payMemo} onChange={(e) => setPayMemo(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPayDialogOpen(false)}
              disabled={payVendor.isPending}
            >
              Cancel
            </Button>
            <Button onClick={submitPayment} disabled={payVendor.isPending}>
              {payVendor.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Post payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
