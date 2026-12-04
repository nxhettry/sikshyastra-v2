"use client";

import { Fragment, useMemo, useState } from "react";
import {
  BookOpen,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "../../AdminLayout";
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
import { Textarea } from "@/components/ui/textarea";
import {
  PARTY_TYPES,
  VOUCHER_TYPES,
  type CreateJournalInput,
  type JournalEntry,
  type PartyType,
  type VoucherType,
} from "@/service/general-ledger/types";
import {
  useAccounts,
  useCreateJournalEntry,
  useJournalEntries,
  useReverseJournalEntry,
} from "@/hooks/general-ledger/use-general-ledger";
import { bsSuffix } from "@/lib/bs-format";

interface LineRow {
  accountId: string;
  debit: string;
  credit: string;
  description: string;
  partyType: PartyType | "";
  partyId: string;
  partyLabel: string;
}

const emptyLine = (): LineRow => ({
  accountId: "",
  debit: "",
  credit: "",
  description: "",
  partyType: "",
  partyId: "",
  partyLabel: "",
});

const requiresParty = (subType: string | null | undefined) =>
  subType === "RECEIVABLE" || subType === "PAYABLE";

const defaultPartyTypeFor = (subType: string | null | undefined): PartyType => {
  // AR accounts mostly serve students; AP accounts mostly serve vendors.
  if (subType === "RECEIVABLE") return "STUDENT";
  return "VENDOR";
};

const VOUCHER_LABELS: Record<VoucherType, string> = {
  JV: "Journal Voucher",
  PV: "Payment Voucher",
  RV: "Receipt Voucher",
  CV: "Contra Voucher",
  SV: "Sales Voucher",
  PUV: "Purchase Voucher",
};

const formatDate = (iso: string) => {
  try {
    return `${new Date(iso).toLocaleDateString()}${bsSuffix(iso)}`;
  } catch {
    return iso;
  }
};

const fmt = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function JournalEntriesPage() {
  const [voucherFilter, setVoucherFilter] = useState<string>("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [viewing, setViewing] = useState<JournalEntry | null>(null);

  const [voucherType, setVoucherType] = useState<VoucherType>("JV");
  const [memo, setMemo] = useState("");
  const [narration, setNarration] = useState("");
  const [reference, setReference] = useState("");
  const [entryDate, setEntryDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [lines, setLines] = useState<LineRow[]>([emptyLine(), emptyLine()]);

  const journalsQuery = useJournalEntries({
    voucherType: voucherFilter === "ALL" ? undefined : voucherFilter,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });
  const accountsQuery = useAccounts({ activeOnly: true, flat: true });
  const createJournal = useCreateJournalEntry();
  const reverseJournal = useReverseJournalEntry();

  const accounts = accountsQuery.data ?? [];
  const journals = journalsQuery.data ?? [];

  const accountSubTypeById = useMemo(() => {
    const map = new Map<string, string | null>();
    accounts.forEach((a) => map.set(a.id, a.subType));
    return map;
  }, [accounts]);

  const totals = useMemo(() => {
    const d = lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
    const c = lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
    return { debit: d, credit: c, diff: d - c };
  }, [lines]);

  const resetForm = () => {
    setVoucherType("JV");
    setMemo("");
    setNarration("");
    setReference("");
    setEntryDate(new Date().toISOString().slice(0, 10));
    setLines([emptyLine(), emptyLine()]);
  };

  const submit = async () => {
    const validLines = lines.filter(
      (l) => l.accountId && (Number(l.debit) > 0 || Number(l.credit) > 0),
    );
    if (validLines.length < 2) {
      toast.error("At least 2 lines with an account and amount are required");
      return;
    }
    if (Math.abs(totals.diff) > 0.01) {
      toast.error("Debits and credits must balance");
      return;
    }
    for (let i = 0; i < validLines.length; i += 1) {
      const l = validLines[i];
      if (requiresParty(accountSubTypeById.get(l.accountId))) {
        if (!l.partyType || !l.partyId.trim()) {
          toast.error(
            `Line ${i + 1}: receivable/payable accounts need a party (type + ID)`,
          );
          return;
        }
      }
    }

    const payload: CreateJournalInput = {
      voucherType,
      memo: memo.trim() || undefined,
      narration: narration.trim() || undefined,
      reference: reference.trim() || undefined,
      date: entryDate ? new Date(entryDate).toISOString() : undefined,
      lines: validLines.map((l) => {
        const subType = accountSubTypeById.get(l.accountId);
        const hasParty = requiresParty(subType) && l.partyType && l.partyId.trim();
        return {
          accountId: l.accountId,
          debit: Number(l.debit) || 0,
          credit: Number(l.credit) || 0,
          description: l.description.trim() || undefined,
          partyType: hasParty ? (l.partyType as PartyType) : undefined,
          partyId: hasParty ? l.partyId.trim() : undefined,
          partyLabel: hasParty
            ? l.partyLabel.trim() || undefined
            : undefined,
        };
      }),
    };

    try {
      await createJournal.mutateAsync(payload);
      toast.success("Journal entry posted");
      resetForm();
      setCreateOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to post entry",
      );
    }
  };

  const reverse = async (entry: JournalEntry) => {
    if (!confirm(`Reverse voucher ${entry.voucherNumber}?`)) return;
    try {
      await reverseJournal.mutateAsync(entry.id);
      toast.success("Entry reversed");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to reverse entry",
      );
    }
  };

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Journal Entries</h1>
            <p className="text-muted-foreground">
              Post and review double-entry journal vouchers.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => journalsQuery.refetch()}
              disabled={journalsQuery.isFetching}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${journalsQuery.isFetching ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New Entry
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filters</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            <div>
              <Label className="mb-1 block text-xs text-gray-500">
                Voucher type
              </Label>
              <Select value={voucherFilter} onValueChange={setVoucherFilter}>
                <SelectTrigger className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All</SelectItem>
                  {VOUCHER_TYPES.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v} — {VOUCHER_LABELS[v]}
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
          <CardContent className="p-0">
            {journalsQuery.isLoading ? (
              <div className="flex items-center justify-center p-12 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading entries...
              </div>
            ) : journals.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 p-12 text-center text-gray-500">
                <BookOpen className="h-10 w-10 text-gray-300" />
                <p className="font-medium">No journal entries yet</p>
                <p className="text-sm">
                  Post your first double-entry voucher to get started.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2 font-medium">Date</th>
                      <th className="px-3 py-2 font-medium">Voucher</th>
                      <th className="px-3 py-2 font-medium">Memo</th>
                      <th className="px-3 py-2 text-right font-medium">
                        Total
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {journals.map((entry) => {
                      const total = entry.lines.reduce(
                        (s, l) => s + l.debit,
                        0,
                      );
                      return (
                        <tr
                          key={entry.id}
                          className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                        >
                          <td className="px-3 py-2 text-sm">
                            {formatDate(entry.date)}
                          </td>
                          <td className="px-3 py-2 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs">
                                {entry.voucherNumber}
                              </span>
                              <Badge variant="secondary" className="text-[10px]">
                                {entry.voucherType}
                              </Badge>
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
                          <td className="px-3 py-2 text-sm text-gray-600">
                            {entry.memo || entry.narration || "—"}
                          </td>
                          <td className="px-3 py-2 text-right text-sm tabular-nums">
                            {fmt(total)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setViewing(entry)}
                                className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-700"
                                title="View"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              {!entry.isReversed && (
                                <button
                                  type="button"
                                  onClick={() => reverse(entry)}
                                  className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-orange-600 dark:hover:bg-gray-700"
                                  title="Reverse"
                                  disabled={reverseJournal.isPending}
                                >
                                  <Undo2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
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

        {/* Create dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>New journal entry</DialogTitle>
            </DialogHeader>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <div>
                <Label>Voucher type</Label>
                <Select
                  value={voucherType}
                  onValueChange={(v) => setVoucherType(v as VoucherType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VOUCHER_TYPES.map((v) => (
                      <SelectItem key={v} value={v}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Date</Label>
                <DualDateInput value={entryDate} onChange={setEntryDate} allowClear={false} />
              </div>
              <div className="md:col-span-2">
                <Label>Reference</Label>
                <Input
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="External reference"
                />
              </div>
              <div className="md:col-span-2">
                <Label>Memo</Label>
                <Input
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="Short label"
                />
              </div>
              <div className="md:col-span-2">
                <Label>Narration</Label>
                <Textarea
                  value={narration}
                  onChange={(e) => setNarration(e.target.value)}
                  rows={2}
                  placeholder="Detailed description"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Lines</Label>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setLines([...lines, emptyLine()])}
                >
                  <Plus className="mr-1 h-3 w-3" /> Add line
                </Button>
              </div>
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-2 py-2 text-left font-medium">
                        Account
                      </th>
                      <th className="px-2 py-2 text-left font-medium">
                        Description
                      </th>
                      <th className="px-2 py-2 text-right font-medium">Debit</th>
                      <th className="px-2 py-2 text-right font-medium">
                        Credit
                      </th>
                      <th className="px-2 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line, idx) => {
                      const lineSubType = accountSubTypeById.get(line.accountId);
                      const partyNeeded = requiresParty(lineSubType);
                      return (
                        <Fragment key={idx}>
                          <tr className="border-t">
                            <td className="px-2 py-1.5">
                              <Select
                                value={line.accountId || "NONE"}
                                onValueChange={(v) => {
                                  const next = [...lines];
                                  const newAccountId = v === "NONE" ? "" : v;
                                  const newSubType = newAccountId
                                    ? accountSubTypeById.get(newAccountId)
                                    : null;
                                  const newPartyNeeded = requiresParty(newSubType);
                                  next[idx] = {
                                    ...next[idx],
                                    accountId: newAccountId,
                                    partyType: newPartyNeeded
                                      ? next[idx].partyType ||
                                        defaultPartyTypeFor(newSubType)
                                      : "",
                                    partyId: newPartyNeeded ? next[idx].partyId : "",
                                    partyLabel: newPartyNeeded
                                      ? next[idx].partyLabel
                                      : "",
                                  };
                                  setLines(next);
                                }}
                              >
                                <SelectTrigger className="h-8">
                                  <SelectValue placeholder="Select account" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="NONE">—</SelectItem>
                                  {accounts.map((a) => (
                                    <SelectItem key={a.id} value={a.id}>
                                      <span
                                        className={
                                          a.isGroup ? "text-gray-400" : undefined
                                        }
                                      >
                                        {a.code} — {a.name}
                                      </span>
                                      {a.isGroup && (
                                        <span className="ml-1.5 rounded bg-gray-100 px-1 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-gray-700 dark:text-gray-400">
                                          group
                                        </span>
                                      )}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </td>
                            <td className="px-2 py-1.5">
                              <Input
                                className="h-8"
                                value={line.description}
                                onChange={(e) => {
                                  const next = [...lines];
                                  next[idx] = {
                                    ...next[idx],
                                    description: e.target.value,
                                  };
                                  setLines(next);
                                }}
                              />
                            </td>
                            <td className="px-2 py-1.5">
                              <Input
                                className="h-8 text-right tabular-nums"
                                type="number"
                                step="0.01"
                                value={line.debit}
                                onChange={(e) => {
                                  const next = [...lines];
                                  next[idx] = {
                                    ...next[idx],
                                    debit: e.target.value,
                                    credit: e.target.value ? "" : next[idx].credit,
                                  };
                                  setLines(next);
                                }}
                              />
                            </td>
                            <td className="px-2 py-1.5">
                              <Input
                                className="h-8 text-right tabular-nums"
                                type="number"
                                step="0.01"
                                value={line.credit}
                                onChange={(e) => {
                                  const next = [...lines];
                                  next[idx] = {
                                    ...next[idx],
                                    credit: e.target.value,
                                    debit: e.target.value ? "" : next[idx].debit,
                                  };
                                  setLines(next);
                                }}
                              />
                            </td>
                            <td className="px-2 py-1.5">
                              {lines.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLines(lines.filter((_, i) => i !== idx))
                                  }
                                  className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600 dark:hover:bg-gray-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                          {partyNeeded && (
                            <tr className="border-t border-dashed bg-amber-50/40 dark:bg-amber-900/10">
                              <td className="px-2 py-1.5" colSpan={5}>
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-medium text-amber-700 dark:text-amber-400">
                                    Party:
                                  </span>
                                  <Select
                                    value={line.partyType || "NONE"}
                                    onValueChange={(v) => {
                                      const next = [...lines];
                                      next[idx] = {
                                        ...next[idx],
                                        partyType: v === "NONE" ? "" : (v as PartyType),
                                      };
                                      setLines(next);
                                    }}
                                  >
                                    <SelectTrigger className="h-7 w-32">
                                      <SelectValue placeholder="Type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="NONE">—</SelectItem>
                                      {PARTY_TYPES.map((p) => (
                                        <SelectItem key={p} value={p}>
                                          {p}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <Input
                                    className="h-7 w-48"
                                    placeholder="Party ID (student/vendor/staff ID)"
                                    value={line.partyId}
                                    onChange={(e) => {
                                      const next = [...lines];
                                      next[idx] = {
                                        ...next[idx],
                                        partyId: e.target.value,
                                      };
                                      setLines(next);
                                    }}
                                  />
                                  <Input
                                    className="h-7 w-56"
                                    placeholder="Party name (cached for ledger)"
                                    value={line.partyLabel}
                                    onChange={(e) => {
                                      const next = [...lines];
                                      next[idx] = {
                                        ...next[idx],
                                        partyLabel: e.target.value,
                                      };
                                      setLines(next);
                                    }}
                                  />
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t bg-gray-50 text-sm font-medium dark:bg-gray-800/60">
                      <td className="px-2 py-2" colSpan={2}>
                        Totals
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">
                        {fmt(totals.debit)}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">
                        {fmt(totals.credit)}
                      </td>
                      <td className="px-2 py-2"></td>
                    </tr>
                    {Math.abs(totals.diff) > 0.01 && (
                      <tr>
                        <td
                          className="px-2 py-2 text-right text-xs text-red-600"
                          colSpan={5}
                        >
                          Difference: {fmt(Math.abs(totals.diff))}{" "}
                          (debits and credits must balance)
                        </td>
                      </tr>
                    )}
                  </tfoot>
                </table>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setCreateOpen(false)}
                disabled={createJournal.isPending}
              >
                Cancel
              </Button>
              <Button onClick={submit} disabled={createJournal.isPending}>
                {createJournal.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Post entry
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* View dialog */}
        <Dialog open={Boolean(viewing)} onOpenChange={(o) => !o && setViewing(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>
                {viewing?.voucherNumber}{" "}
                <span className="ml-2 text-sm text-gray-500">
                  ({viewing?.voucherType})
                </span>
              </DialogTitle>
            </DialogHeader>
            {viewing && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-xs text-gray-500">Date</div>
                    <div>{formatDate(viewing.date)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Reference</div>
                    <div>{viewing.reference || "—"}</div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-xs text-gray-500">Memo</div>
                    <div>{viewing.memo || "—"}</div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-xs text-gray-500">Narration</div>
                    <div>{viewing.narration || "—"}</div>
                  </div>
                </div>
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-gray-800/60">
                      <tr>
                        <th className="px-2 py-2 text-left">Account</th>
                        <th className="px-2 py-2 text-left">Description / Party</th>
                        <th className="px-2 py-2 text-right">Debit</th>
                        <th className="px-2 py-2 text-right">Credit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewing.lines.map((line) => (
                        <tr key={line.id} className="border-t align-top">
                          <td className="px-2 py-1.5">
                            <span className="font-mono text-xs text-gray-500">
                              {line.account?.code}
                            </span>{" "}
                            {line.account?.name}
                          </td>
                          <td className="px-2 py-1.5 text-gray-600">
                            <div>{line.description || "—"}</div>
                            {line.partyType && line.partyId && (
                              <div className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">
                                {line.partyType}:{" "}
                                {line.partyLabel || line.partyId}
                              </div>
                            )}
                          </td>
                          <td className="px-2 py-1.5 text-right tabular-nums">
                            {line.debit ? fmt(line.debit) : ""}
                          </td>
                          <td className="px-2 py-1.5 text-right tabular-nums">
                            {line.credit ? fmt(line.credit) : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setViewing(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
