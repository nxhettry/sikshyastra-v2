"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Printer, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "../../../../AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DualDateInput } from "@/components/DualDateInput";
import { DualDateRangeInput } from "@/components/DualDateRangeInput";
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
import {
  useAccounts,
  usePartyLedger,
  usePayVendor,
  useVendorBalance,
} from "@/hooks/general-ledger/use-general-ledger";
import {
  PARTY_TYPES,
  type AccountSubType,
  type PartyType,
  type VendorBillBalance,
} from "@/service/general-ledger/types";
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

const isValidPartyType = (v: string): v is PartyType =>
  (PARTY_TYPES as readonly string[]).includes(v);

// Sub-types we surface in the per-party account filter. STUDENT and VENDOR
// most commonly hit AR / AP, STAFF additionally touches payroll heads, so we
// also expose the broader EXPENSE / PAYABLE buckets via this filter.
const RELEVANT_SUBTYPES: Record<PartyType, AccountSubType[]> = {
  STUDENT: ["RECEIVABLE"],
  VENDOR: ["PAYABLE"],
  STAFF: ["PAYABLE", "RECEIVABLE"],
  OTHER: ["RECEIVABLE", "PAYABLE"],
};

const STATEMENT_LABEL: Record<PartyType, string> = {
  STUDENT: "Student statement",
  VENDOR: "Vendor statement",
  STAFF: "Staff statement",
  OTHER: "Party statement",
};

const ALL_ACCOUNTS = "__all__";

export default function PartyLedgerPage({
  params,
}: {
  params: Promise<{ partyType: string; partyId: string }>;
}) {
  const { partyType: rawType, partyId: rawId } = use(params);
  const partyType = isValidPartyType(rawType) ? rawType : null;
  const partyId = decodeURIComponent(rawId);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [accountId, setAccountId] = useState<string>(ALL_ACCOUNTS);

  const { data: allAccounts } = useAccounts({ activeOnly: true, flat: true });

  // Only show accounts whose sub-type is relevant for the chosen party.
  const accountOptions = useMemo(() => {
    if (!partyType || !allAccounts) return [];
    const subTypes = new Set<AccountSubType>(RELEVANT_SUBTYPES[partyType]);
    return allAccounts.filter(
      (acc) => acc.subType && subTypes.has(acc.subType),
    );
  }, [allAccounts, partyType]);

  const { data, isLoading, isFetching, refetch } = usePartyLedger(
    partyType ?? undefined,
    partyId,
    {
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      accountId: accountId !== ALL_ACCOUNTS ? accountId : undefined,
    },
  );

  // Bill-level AP tracking only applies to vendors — student/staff balances
  // are tracked through their own dedicated ledgers.
  const isVendor = partyType === "VENDOR";
  const vendorBalanceQuery = useVendorBalance(isVendor ? partyId : undefined);
  const vendorBills = vendorBalanceQuery.data?.bills ?? [];
  const payVendor = usePayVendor();

  const cashBankAccounts = useMemo(
    () => (allAccounts ?? []).filter((a) => a.subType === "CASH" || a.subType === "BANK"),
    [allAccounts],
  );

  const AUTO_TARGET = "__auto__";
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
        vendorId: partyId,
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
      refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post payment");
    }
  };

  const STATUS_VARIANT: Record<VendorBillBalance["status"], "secondary" | "outline" | "destructive"> = {
    PAID: "secondary",
    PARTIAL: "outline",
    UNPAID: "destructive",
  };

  if (!partyType) {
    return (
      <AdminLayout activeView="school_accounting" defaultCollapsed>
        <Card>
          <CardContent className="p-12 text-center text-gray-500">
            Unknown party type "{rawType}".
          </CardContent>
        </Card>
      </AdminLayout>
    );
  }

  const periodLabel =
    fromDate && toDate
      ? `${formatDate(fromDate)} → ${formatDate(toDate)}`
      : fromDate
        ? `From ${formatDate(fromDate)}`
        : toDate
          ? `Up to ${formatDate(toDate)}`
          : "Since beginning";

  const opening = data?.openingBalance ?? 0;
  const closing = data?.closingBalance ?? 0;
  const periodDebit = data?.periodDebit ?? data?.totalDebit ?? 0;
  const periodCredit = data?.periodCredit ?? data?.totalCredit ?? 0;

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6 print:space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
          <div>
            <Link
              href={`/admin/accounting/parties/${partyType}`}
              className="mb-2 inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              Back to {partyType.toLowerCase()} list
            </Link>
            <h1 className="text-3xl font-bold tracking-tight">
              {data?.party.label || partyId}
            </h1>
            <p className="text-muted-foreground">
              {STATEMENT_LABEL[partyType]} ·{" "}
              <span className="font-mono text-xs">{partyId}</span>
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => window.print()}
              disabled={isFetching || isLoading}
            >
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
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
        </div>

        {/* Statement header — visible on screen and on the printed page. */}
        <div className="hidden border-b pb-3 print:block">
          <div className="text-lg font-semibold">
            {STATEMENT_LABEL[partyType]}
          </div>
          <div className="text-sm">
            <span className="font-medium">{data?.party.label || partyId}</span>
            <span className="text-gray-500"> · {partyId}</span>
          </div>
          <div className="text-xs text-gray-500">Period: {periodLabel}</div>
        </div>

        <Card className="print:hidden">
          <CardHeader>
            <CardTitle className="text-base">Filters</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            <DualDateRangeInput
              from={fromDate}
              to={toDate}
              onChangeFrom={setFromDate}
              onChangeTo={setToDate}
              className="min-w-[280px]"
            />
            <div className="min-w-[18rem]">
              <Label className="mb-1 block text-xs text-gray-500">
                Account
              </Label>
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger>
                  <SelectValue placeholder="All accounts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_ACCOUNTS}>All accounts</SelectItem>
                  {accountOptions.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.code} — {acc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {isVendor && (
          <Card className="print:hidden">
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle className="text-base">Bills & payments</CardTitle>
              <Button size="sm" onClick={() => openPayDialog()}>
                Pay vendor
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {vendorBalanceQuery.isLoading ? (
                <div className="flex items-center justify-center p-8 text-gray-500">
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Loading bills...
                </div>
              ) : vendorBills.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-500">
                  No credit-mode bills for this vendor.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                      <tr>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Bill</th>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2 text-right">Total</th>
                        <th className="px-3 py-2 text-right">Paid</th>
                        <th className="px-3 py-2 text-right">Due</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vendorBills.map((bill) => (
                        <tr
                          key={`${bill.billType}-${bill.billId}`}
                          className="border-b last:border-0"
                        >
                          <td className="px-3 py-2">{formatDate(bill.date)}</td>
                          <td className="px-3 py-2 font-mono text-xs">{bill.label}</td>
                          <td className="px-3 py-2 text-xs text-gray-500">
                            {bill.billType === "PURCHASE_BILL" ? "Purchase bill" : "Expense entry"}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">{fmt(bill.total)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{fmt(bill.paid)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{fmt(bill.due)}</td>
                          <td className="px-3 py-2">
                            <Badge variant={STATUS_VARIANT[bill.status]}>{bill.status}</Badge>
                          </td>
                          <td className="px-3 py-2 text-right">
                            {bill.due > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openPayDialog(bill)}
                              >
                                Pay
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    {vendorBalanceQuery.data && vendorBalanceQuery.data.advanceCredit > 0 && (
                      <tfoot>
                        <tr className="border-t bg-gray-50 dark:bg-gray-800/60">
                          <td className="px-3 py-2 text-xs text-gray-500" colSpan={8}>
                            Advance credit with this vendor (paid but not applied to any bill):{" "}
                            <span className="font-medium tabular-nums">
                              {fmt(vendorBalanceQuery.data.advanceCredit)}
                            </span>
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center p-12 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading statement...
              </div>
            ) : !data ? (
              <div className="p-12 text-center text-gray-500">
                No data for this {partyType.toLowerCase()}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2 font-medium">Date</th>
                      <th className="px-3 py-2 font-medium">Voucher</th>
                      <th className="px-3 py-2 font-medium">Account</th>
                      <th className="px-3 py-2 font-medium">Description</th>
                      <th className="px-3 py-2 text-right font-medium">
                        Debit
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Credit
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Balance
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-100 bg-amber-50/50 dark:border-gray-800 dark:bg-amber-900/10">
                      <td className="px-3 py-2 font-medium text-amber-900 dark:text-amber-200">
                        {fromDate ? formatDate(fromDate) : "—"}
                      </td>
                      <td
                        className="px-3 py-2 text-xs italic text-amber-900 dark:text-amber-200"
                        colSpan={5}
                      >
                        Opening balance
                      </td>
                      <td className="px-3 py-2 text-right font-medium tabular-nums text-amber-900 dark:text-amber-200">
                        {fmt(Math.abs(opening))}{" "}
                        <span className="text-xs text-amber-700/70 dark:text-amber-300/70">
                          {opening > 0 ? "DR" : opening < 0 ? "CR" : ""}
                        </span>
                      </td>
                    </tr>
                    {data.entries.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-3 py-8 text-center text-gray-500"
                        >
                          No transactions in this period.
                        </td>
                      </tr>
                    ) : (
                      data.entries.map((entry, idx) => (
                        <tr
                          key={`${entry.voucherNumber}-${idx}`}
                          className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                        >
                          <td className="px-3 py-2">{formatDate(entry.date)}</td>
                          <td className="px-3 py-2 font-mono text-xs">
                            {entry.voucherNumber}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-600">
                            {entry.account.code} — {entry.account.name}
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
                            {fmt(Math.abs(entry.balance))}{" "}
                            <span className="text-xs text-gray-400">
                              {entry.balance > 0
                                ? "DR"
                                : entry.balance < 0
                                  ? "CR"
                                  : ""}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="border-t bg-gray-50 text-sm dark:bg-gray-800/60">
                      <td
                        className="px-3 py-2 text-xs uppercase tracking-wide text-gray-500"
                        colSpan={4}
                      >
                        Period movement
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {fmt(periodDebit)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {fmt(periodCredit)}
                      </td>
                      <td className="px-3 py-2"></td>
                    </tr>
                    <tr className="border-t bg-gray-100 font-semibold dark:bg-gray-800">
                      <td className="px-3 py-2" colSpan={6}>
                        Closing balance{toDate ? ` as of ${formatDate(toDate)}` : ""}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {fmt(Math.abs(closing))}{" "}
                        <span className="text-xs text-gray-500">
                          {closing > 0 ? "DR" : closing < 0 ? "CR" : ""}
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {isVendor && (
        <Dialog open={payDialogOpen} onOpenChange={setPayDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Pay vendor</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="mb-1 block text-xs text-gray-500">Applies to</Label>
                <Select value={payTarget} onValueChange={setPayTarget}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={AUTO_TARGET}>
                      Auto — oldest unpaid bill first
                    </SelectItem>
                    {vendorBills
                      .filter((b) => b.due > 0)
                      .map((b) => (
                        <SelectItem key={`${b.billType}:${b.billId}`} value={`${b.billType}:${b.billId}`}>
                          {b.label} · due {fmt(b.due)}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <p className="mt-1 text-xs text-gray-500">
                  Any amount beyond what the targeted bill(s) owe cascades to the
                  vendor&apos;s other open bills, then becomes advance credit.
                </p>
              </div>
              <div>
                <Label>Amount</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label>Cash / Bank account</Label>
                <Select value={payBankAccountId} onValueChange={setPayBankAccountId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Where the payment is paid from" />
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
                <Label>Date</Label>
                <DualDateInput value={payDate} onChange={setPayDate} allowClear={false} />
              </div>
              <div>
                <Label>Reference</Label>
                <Input
                  value={payReference}
                  onChange={(e) => setPayReference(e.target.value)}
                  placeholder="Cheque / transfer reference"
                />
              </div>
              <div>
                <Label>Memo</Label>
                <Input
                  value={payMemo}
                  onChange={(e) => setPayMemo(e.target.value)}
                />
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
      )}
    </AdminLayout>
  );
}
