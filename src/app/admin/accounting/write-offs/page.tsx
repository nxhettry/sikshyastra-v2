"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Loader2, RefreshCw, Users } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  useAccounts,
  useJournalEntries,
  usePartyBalances,
  useWriteOffBadDebt,
} from "@/hooks/general-ledger/use-general-ledger";
import type {
  PartyBalanceRow,
  WriteOffBadDebtInput,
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

export default function WriteOffsPage() {
  const [target, setTarget] = useState<PartyBalanceRow | null>(null);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [memo, setMemo] = useState("");
  const [reference, setReference] = useState("");

  const accountsQuery = useAccounts({ activeOnly: true, flat: true });
  const balancesQuery = usePartyBalances("STUDENT", { nonZeroOnly: true });
  const writeOff = useWriteOffBadDebt();

  const badDebtAccount = useMemo(
    () => accountsQuery.data?.find((a) => a.code === "5295"),
    [accountsQuery.data],
  );

  // Past write-offs: any journal touching 5295 Bad Debt Expense.
  const writeOffsQuery = useJournalEntries(
    badDebtAccount ? { accountId: badDebtAccount.id } : undefined,
  );

  const debtors = useMemo(
    () =>
      (balancesQuery.data?.parties ?? []).filter((p) => p.balance > 0.01),
    [balancesQuery.data],
  );

  const openDialog = (party: PartyBalanceRow) => {
    setTarget(party);
    setAmount(party.balance.toFixed(2));
    setDate(new Date().toISOString().slice(0, 10));
    setMemo("");
    setReference("");
  };

  const closeDialog = () => {
    setTarget(null);
    setAmount("");
    setMemo("");
    setReference("");
  };

  const submit = async () => {
    if (!target) return;
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      toast.error("Amount must be positive");
      return;
    }
    if (amt > target.balance + 0.01) {
      toast.error(
        `Write-off (${fmt(amt)}) exceeds outstanding balance (${fmt(target.balance)})`,
      );
      return;
    }

    const payload: WriteOffBadDebtInput = {
      studentId: target.partyId,
      studentLabel: target.partyLabel || target.partyId,
      amount: amt,
      date: date ? new Date(date).toISOString() : undefined,
      memo: memo.trim() || undefined,
      reference: reference.trim() || undefined,
    };

    try {
      await writeOff.mutateAsync(payload);
      toast.success("Write-off posted");
      closeDialog();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to post write-off",
      );
    }
  };

  const refreshAll = () => {
    balancesQuery.refetch();
    writeOffsQuery.refetch();
  };

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Bad Debt Write-offs
            </h1>
            <p className="text-muted-foreground">
              Write off uncollectible student dues. Posts a journal voucher{" "}
              <span className="font-mono">
                DR Bad Debt Expense (5295) / CR Student Receivable (1131)
              </span>{" "}
              tagged with the student so their AR balance drops to zero.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={refreshAll}
            disabled={balancesQuery.isFetching || writeOffsQuery.isFetching}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${balancesQuery.isFetching || writeOffsQuery.isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Students with outstanding balances
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {balancesQuery.isLoading ? (
              <div className="flex items-center justify-center p-12 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading balances...
              </div>
            ) : debtors.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 p-12 text-center text-gray-500">
                <Users className="h-10 w-10 text-gray-300" />
                <p className="font-medium">No outstanding student dues</p>
                <p className="text-sm">
                  All student AR is settled — nothing to write off.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2 font-medium">Student</th>
                      <th className="px-3 py-2 font-medium">Accounts</th>
                      <th className="px-3 py-2 text-right font-medium">
                        Outstanding
                      </th>
                      <th className="px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {debtors.map((p) => (
                      <tr
                        key={p.partyId}
                        className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                      >
                        <td className="px-3 py-2">
                          <div className="font-medium">
                            {p.partyLabel || p.partyId}
                          </div>
                          {p.partyLabel && (
                            <div className="font-mono text-xs text-gray-500">
                              {p.partyId}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex flex-wrap gap-1">
                            {p.accounts.map((a) => (
                              <Badge
                                key={a.accountId}
                                variant="secondary"
                                className="text-[10px]"
                              >
                                {a.accountCode} — {a.accountName}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-medium tabular-nums text-blue-700 dark:text-blue-400">
                          {fmt(p.balance)}{" "}
                          <span className="text-xs text-gray-400">DR</span>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openDialog(p)}
                          >
                            <AlertTriangle className="mr-1 h-3 w-3" />
                            Write off
                          </Button>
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
            <CardTitle className="text-base">Recent write-offs</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {!badDebtAccount ? (
              <div className="p-12 text-center text-sm text-gray-500">
                Account 5295 (Bad Debt Expense) is missing — run "Load default
                chart" from the Chart of Accounts page.
              </div>
            ) : writeOffsQuery.isLoading ? (
              <div className="flex items-center justify-center p-12 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading...
              </div>
            ) : !writeOffsQuery.data || writeOffsQuery.data.length === 0 ? (
              <div className="p-12 text-center text-sm text-gray-500">
                No write-offs posted yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2 font-medium">Date</th>
                      <th className="px-3 py-2 font-medium">Voucher</th>
                      <th className="px-3 py-2 font-medium">Student</th>
                      <th className="px-3 py-2 text-right font-medium">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {writeOffsQuery.data.map((entry) => {
                      const total = entry.lines.reduce(
                        (s, l) => s + l.debit,
                        0,
                      );
                      const studentLine = entry.lines.find(
                        (l) => l.partyType === "STUDENT",
                      );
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

        <Dialog open={Boolean(target)} onOpenChange={(o) => !o && closeDialog()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                Write off {target?.partyLabel || target?.partyId}
              </DialogTitle>
            </DialogHeader>
            {target && (
              <div className="space-y-4">
                <div className="rounded-md border bg-amber-50 p-3 text-sm dark:bg-amber-900/10">
                  <div className="text-xs uppercase tracking-wide text-amber-700 dark:text-amber-400">
                    Outstanding AR
                  </div>
                  <div className="text-lg font-semibold tabular-nums">
                    {fmt(target.balance)}
                  </div>
                </div>

                <div>
                  <Label>Amount to write off</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Defaults to the full outstanding balance. Reduce to write
                    off only part of the receivable.
                  </p>
                </div>
                <div>
                  <Label>Date</Label>
                  <DualDateInput value={date} onChange={setDate} allowClear={false} />
                </div>
                <div>
                  <Label>Reference</Label>
                  <Input
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Approval ref, board minute, etc."
                  />
                </div>
                <div>
                  <Label>Reason / memo</Label>
                  <Textarea
                    rows={2}
                    value={memo}
                    onChange={(e) => setMemo(e.target.value)}
                    placeholder="Why this debt is being written off"
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={closeDialog}
                disabled={writeOff.isPending}
              >
                Cancel
              </Button>
              <Button onClick={submit} disabled={writeOff.isPending}>
                {writeOff.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Post write-off
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
