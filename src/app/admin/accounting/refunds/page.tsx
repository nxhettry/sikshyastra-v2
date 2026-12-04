"use client";

import { useMemo, useState } from "react";
import { Loader2, RefreshCw, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "../../AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DualDateInput } from "@/components/DualDateInput";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  useJournalEntries,
  useRefundReceipt,
} from "@/hooks/general-ledger/use-general-ledger";
import type { RefundReceiptInput } from "@/service/general-ledger/types";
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

const NO_RECEIPT = "__NONE__";
const DEFAULT_REFUND = "__DEFAULT__";

export default function RefundsPage() {
  const [sourceReceiptId, setSourceReceiptId] = useState<string>(NO_RECEIPT);
  const [studentId, setStudentId] = useState("");
  const [studentLabel, setStudentLabel] = useState("");
  const [cashOrBankAccountId, setCashOrBankAccountId] = useState("");
  const [refundAccountId, setRefundAccountId] = useState<string>(DEFAULT_REFUND);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [memo, setMemo] = useState("");
  const [reference, setReference] = useState("");

  const accountsQuery = useAccounts({ activeOnly: true, flat: true });
  const receiptsQuery = useJournalEntries({ voucherType: "RV" });
  const refundsQuery = useJournalEntries({ voucherType: "PV" });
  const refundReceipt = useRefundReceipt();

  const accounts = accountsQuery.data ?? [];
  const receipts = receiptsQuery.data ?? [];
  const allRefunds = refundsQuery.data ?? [];

  // Only refund-style PVs — those whose source is an RV (linked via sourceType).
  const refunds = useMemo(
    () => allRefunds.filter((entry) => entry.sourceType === "RV"),
    [allRefunds],
  );

  const cashBankAccounts = useMemo(
    () =>
      accounts.filter((a) => a.subType === "CASH" || a.subType === "BANK"),
    [accounts],
  );

  // Anything that can absorb the contra-debit: 4600 (default), 2120 (advance),
  // or any income head if the user wants to credit it back directly.
  const refundEligibleAccounts = useMemo(
    () =>
      accounts.filter(
        (a) =>
          a.code === "4600" ||
          a.code === "2120" ||
          a.subType === "DISCOUNT_GIVEN" ||
          a.subType === "SERVICE_INCOME" ||
          a.subType === "SALES",
      ),
    [accounts],
  );

  const onSelectReceipt = (value: string) => {
    setSourceReceiptId(value);
    if (value === NO_RECEIPT) return;
    const receipt = receipts.find((r) => r.id === value);
    if (!receipt) return;
    // Auto-fill from the receipt's AR (student) line.
    const studentLine = receipt.lines.find(
      (l) => l.partyType === "STUDENT" && l.partyId,
    );
    if (studentLine) {
      setStudentId(studentLine.partyId || "");
      setStudentLabel(studentLine.partyLabel || studentLine.partyId || "");
    }
    const total = receipt.lines.reduce((s, l) => s + l.debit, 0);
    if (total > 0) setAmount(String(total));
    // The original receipt's cash/bank account is the debit side.
    const cashLine = receipt.lines.find((l) => l.debit > 0);
    if (cashLine?.accountId) setCashOrBankAccountId(cashLine.accountId);
  };

  const resetForm = () => {
    setSourceReceiptId(NO_RECEIPT);
    setStudentId("");
    setStudentLabel("");
    setRefundAccountId(DEFAULT_REFUND);
    setAmount("");
    setDate(new Date().toISOString().slice(0, 10));
    setMemo("");
    setReference("");
  };

  const submit = async () => {
    const amt = Number(amount);
    if (!studentId.trim() || !studentLabel.trim()) {
      toast.error("Student ID and name are required");
      return;
    }
    if (!cashOrBankAccountId) {
      toast.error("Pick the cash or bank account to refund from");
      return;
    }
    if (!amt || amt <= 0) {
      toast.error("Amount must be positive");
      return;
    }

    const payload: RefundReceiptInput = {
      studentId: studentId.trim(),
      studentLabel: studentLabel.trim(),
      cashOrBankAccountId,
      amount: amt,
      refundAccountId:
        refundAccountId === DEFAULT_REFUND ? undefined : refundAccountId,
      sourceReceiptId:
        sourceReceiptId === NO_RECEIPT ? undefined : sourceReceiptId,
      date: date ? new Date(date).toISOString() : undefined,
      memo: memo.trim() || undefined,
      reference: reference.trim() || undefined,
    };

    try {
      await refundReceipt.mutateAsync(payload);
      toast.success("Refund posted");
      resetForm();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to post refund",
      );
    }
  };

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Refunds</h1>
            <p className="text-muted-foreground">
              Refund a fee already received. Posts a payment voucher{" "}
              <span className="font-mono">DR Refunds & Adjustments (4600) /
              CR Cash/Bank</span>{" "}
              and tags the line with the student so it shows in their party
              ledger.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              receiptsQuery.refetch();
              refundsQuery.refetch();
            }}
            disabled={receiptsQuery.isFetching || refundsQuery.isFetching}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${receiptsQuery.isFetching || refundsQuery.isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Undo2 className="h-4 w-4" />
              Issue refund
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="mb-1 block text-xs text-gray-500">
                Source receipt (optional)
              </Label>
              <Select value={sourceReceiptId} onValueChange={onSelectReceipt}>
                <SelectTrigger>
                  <SelectValue placeholder="Pick the receipt being refunded" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_RECEIPT}>
                    None — refund without linking to a receipt
                  </SelectItem>
                  {receipts.map((r) => {
                    const total = r.lines.reduce((s, l) => s + l.debit, 0);
                    const studentLine = r.lines.find(
                      (l) => l.partyType === "STUDENT",
                    );
                    return (
                      <SelectItem key={r.id} value={r.id}>
                        {r.voucherNumber} · {formatDate(r.date)} ·{" "}
                        {studentLine?.partyLabel ||
                          studentLine?.partyId ||
                          "—"}{" "}
                        · ₹{fmt(total)}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-gray-500">
                Picking a receipt auto-fills student, amount, and bank — and
                links the refund to it for audit.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label>Student ID</Label>
                <Input
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="Internal student ID"
                />
              </div>
              <div>
                <Label>Student name</Label>
                <Input
                  value={studentLabel}
                  onChange={(e) => setStudentLabel(e.target.value)}
                  placeholder="Display name (cached for ledger)"
                />
              </div>
              <div>
                <Label>Cash / Bank account</Label>
                <Select
                  value={cashOrBankAccountId}
                  onValueChange={setCashOrBankAccountId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Where the refund is paid from" />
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
                <Label>Amount</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label>Refund account (advanced)</Label>
                <Select
                  value={refundAccountId}
                  onValueChange={setRefundAccountId}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={DEFAULT_REFUND}>
                      Default — 4600 Refunds & Adjustments
                    </SelectItem>
                    {refundEligibleAccounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.code} — {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="mt-1 text-xs text-gray-500">
                  Override only if refunding an advance fee (pick 2120) or
                  another non-default head.
                </p>
              </div>
              <div>
                <Label>Date</Label>
                <DualDateInput value={date} onChange={setDate} allowClear={false} />
              </div>
              <div className="md:col-span-2">
                <Label>Reference</Label>
                <Input
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Cheque / transfer reference"
                />
              </div>
              <div className="md:col-span-2">
                <Label>Memo</Label>
                <Textarea
                  rows={2}
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="Reason for refund"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={resetForm}
                disabled={refundReceipt.isPending}
              >
                Reset
              </Button>
              <Button onClick={submit} disabled={refundReceipt.isPending}>
                {refundReceipt.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Post refund
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent refunds</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {refundsQuery.isLoading ? (
              <div className="flex items-center justify-center p-12 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading...
              </div>
            ) : refunds.length === 0 ? (
              <div className="p-12 text-center text-sm text-gray-500">
                No refunds issued yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2 font-medium">Date</th>
                      <th className="px-3 py-2 font-medium">Voucher</th>
                      <th className="px-3 py-2 font-medium">Student</th>
                      <th className="px-3 py-2 font-medium">Source receipt</th>
                      <th className="px-3 py-2 text-right font-medium">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {refunds.map((entry) => {
                      const total = entry.lines.reduce(
                        (s, l) => s + l.debit,
                        0,
                      );
                      const studentLine = entry.lines.find(
                        (l) => l.partyType === "STUDENT",
                      );
                      const sourceReceipt = entry.sourceId
                        ? receipts.find((r) => r.id === entry.sourceId)
                        : null;
                      return (
                        <tr
                          key={entry.id}
                          className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                        >
                          <td className="px-3 py-2">{formatDate(entry.date)}</td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs">
                                {entry.voucherNumber}
                              </span>
                              {entry.isReversed && (
                                <Badge
                                  variant="destructive"
                                  className="text-[10px]"
                                >
                                  reversed
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            {studentLine?.partyLabel ||
                              studentLine?.partyId ||
                              "—"}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-gray-500">
                            {sourceReceipt?.voucherNumber || "—"}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {fmt(total)}
                          </td>
                        </tr>
                      );
                    })}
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
