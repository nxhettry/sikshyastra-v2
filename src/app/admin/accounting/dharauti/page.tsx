"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, PiggyBank, Search, Undo2 } from "lucide-react";
import { AdminLayout } from "../../AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { accountingApi, ReceiptPaymentMethod } from "@/service/accounting/api";
import {
  useDepositDharauti,
  useDharautiSummary,
  useForfeitDharauti,
  useRefundDharauti,
  useSettleDharauti,
  useVoidDharautiTransaction,
} from "@/hooks/useDharauti";
import { formatBs } from "../lib/bs-format";
import {
  buildStudentSearchResults,
  STUDENT_SEARCH_MIN_LENGTH,
  type StudentSearchResult,
} from "../components/student-search-results";

function fmt(n: number) {
  return n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function useDebounce(value: string, delay = 350): string {
  const [d, setD] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setD(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return d;
}

type DharautiActionType = "deposit" | "settlement" | "forfeiture" | "refund";

const ACTION_LABELS: Record<DharautiActionType, string> = {
  deposit: "Deposit",
  settlement: "Settle against dues",
  forfeiture: "Forfeit",
  refund: "Refund",
};

const TYPE_BADGE: Record<string, string> = {
  deposit: "bg-emerald-50 text-emerald-700 border-emerald-200",
  settlement: "bg-blue-50 text-blue-700 border-blue-200",
  forfeiture: "bg-red-50 text-red-700 border-red-200",
  refund: "bg-amber-50 text-amber-700 border-amber-200",
  void: "bg-gray-100 text-gray-600 border-gray-200",
  reversal: "bg-gray-100 text-gray-600 border-gray-200",
};

function StudentSearchPanel({
  onSelect,
}: {
  onSelect: (studentId: string, fullname: string) => void;
}) {
  const [query, setQuery] = useState("");
  const search = useDebounce(query.trim());
  const canSearch = search.length >= STUDENT_SEARCH_MIN_LENGTH;

  const { data, isLoading } = useQuery({
    queryKey: ["accounting", "students", search],
    queryFn: () => accountingApi.listStudents({ search: search || undefined }),
    enabled: canSearch,
    placeholderData: (previous) => previous,
    staleTime: 30_000,
  });
  const results = useMemo(() => buildStudentSearchResults(data), [data]);

  const nameOf = (r: StudentSearchResult) =>
    r.kind === "account" ? r.account.student.fullname : r.student.fullname;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search student by name..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>
      {canSearch && isLoading && (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Searching...
        </div>
      )}
      {!canSearch && (
        <p className="py-6 text-center text-sm text-gray-400">
          Type at least {STUDENT_SEARCH_MIN_LENGTH} characters to search
        </p>
      )}
      {canSearch && !isLoading && results.length === 0 && (
        <p className="py-6 text-center text-sm text-gray-400">No students found</p>
      )}
      <div className="max-h-[calc(100vh-22rem)] space-y-1.5 overflow-y-auto pr-1">
        {results.map((r) => (
          <button
            key={r.studentId}
            onClick={() => onSelect(r.studentId, nameOf(r))}
            className="w-full rounded-xl border border-gray-100 bg-white p-3 text-left transition-all hover:border-indigo-200 hover:bg-indigo-50/30"
          >
            <p className="text-sm font-medium text-gray-900">{nameOf(r)}</p>
            {r.kind === "account" ? (
              <p className="mt-0.5 text-[11px] text-gray-400">
                {r.account.className}
                {r.account.sectionName ? ` · ${r.account.sectionName}` : ""}
              </p>
            ) : (
              <p className="mt-0.5 text-[11px] text-gray-400">{r.student.phone}</p>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function DharautiActionForm({ studentUserId }: { studentUserId: string }) {
  const [type, setType] = useState<DharautiActionType>("deposit");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<ReceiptPaymentMethod>("cash");
  const [notes, setNotes] = useState("");

  const deposit = useDepositDharauti();
  const settle = useSettleDharauti();
  const forfeit = useForfeitDharauti();
  const refund = useRefundDharauti();
  const isPending =
    deposit.isPending || settle.isPending || forfeit.isPending || refund.isPending;

  const needsPaymentMethod = type === "deposit" || type === "refund";

  const submit = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      toast.error("Amount must be positive");
      return;
    }

    try {
      if (type === "deposit") {
        await deposit.mutateAsync({
          studentUserId,
          amount: amt,
          paymentMethod,
          notes: notes.trim() || undefined,
        });
      } else if (type === "settlement") {
        await settle.mutateAsync({
          studentUserId,
          amount: amt,
          notes: notes.trim() || undefined,
        });
      } else if (type === "forfeiture") {
        await forfeit.mutateAsync({
          studentUserId,
          amount: amt,
          reason: notes.trim() || undefined,
        });
      } else {
        await refund.mutateAsync({
          studentUserId,
          amount: amt,
          paymentMethod,
          notes: notes.trim() || undefined,
        });
      }
      toast.success(`${ACTION_LABELS[type]} recorded`);
      setAmount("");
      setNotes("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : `Failed to record ${ACTION_LABELS[type]}`,
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <Label className="mb-1 block text-xs text-gray-500">Action</Label>
          <Select value={type} onValueChange={(v) => setType(v as DharautiActionType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(ACTION_LABELS) as DharautiActionType[]).map((t) => (
                <SelectItem key={t} value={t}>
                  {ACTION_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="mb-1 block text-xs text-gray-500">Amount</Label>
          <Input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>
        {needsPaymentMethod && (
          <div>
            <Label className="mb-1 block text-xs text-gray-500">Payment method</Label>
            <Select
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v as ReceiptPaymentMethod)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="bank_transfer">Bank transfer</SelectItem>
                <SelectItem value="card">Card</SelectItem>
                <SelectItem value="upi">UPI</SelectItem>
                <SelectItem value="online">Online</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
        <div className={needsPaymentMethod ? "" : "md:col-span-2"}>
          <Label className="mb-1 block text-xs text-gray-500">
            {type === "forfeiture" ? "Reason" : "Notes"}
          </Label>
          <Textarea rows={1} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>
      <div className="flex justify-end">
        <Button onClick={submit} disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {ACTION_LABELS[type]}
        </Button>
      </div>
    </div>
  );
}

function VoidDepositButton({ transactionId }: { transactionId: string }) {
  const voidTxn = useVoidDharautiTransaction();
  const [reason, setReason] = useState("");

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
          <Undo2 className="mr-1 h-3.5 w-3.5" /> Void
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Void this deposit?</AlertDialogTitle>
          <AlertDialogDescription>
            This reverses the deposit and its GL posting. It cannot be undone, and only works
            if none of this deposit has already been settled, forfeited, or refunded.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Textarea
          rows={2}
          placeholder="Reason (optional)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={async () => {
              try {
                await voidTxn.mutateAsync({ transactionId, reason: reason.trim() || undefined });
                toast.success("Deposit voided");
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Failed to void deposit");
              }
            }}
          >
            Void deposit
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function StudentDharautiPanel({
  studentUserId,
  fullname,
}: {
  studentUserId: string;
  fullname: string;
}) {
  const { data, isLoading } = useDharautiSummary(studentUserId);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-base">{fullname}</CardTitle>
            <p className="text-xs text-gray-500">Dharauti (security deposit) account</p>
          </div>
          <Badge
            className={
              (data?.balance ?? 0) > 0
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-gray-200 bg-gray-50 text-gray-600"
            }
          >
            Balance: {fmt(data?.balance ?? 0)}
          </Badge>
        </CardHeader>
        <CardContent>
          <PermissionGate anyOf={["accounting:dharauti:manage"]}>
            <DharautiActionForm studentUserId={studentUserId} />
          </PermissionGate>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Transaction history</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center p-12 text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading...
            </div>
          ) : !data || data.transactions.length === 0 ? (
            <div className="p-12 text-center text-sm text-gray-500">
              No dharauti transactions yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                  <tr>
                    <th className="px-3 py-2 font-medium">Date</th>
                    <th className="px-3 py-2 font-medium">Type</th>
                    <th className="px-3 py-2 font-medium">Description</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                    <th className="px-3 py-2 text-right font-medium">Balance</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {data.transactions.map((t) => (
                    <tr
                      key={t.id}
                      className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                    >
                      <td className="px-3 py-2">{formatBs(t.createdAt)}</td>
                      <td className="px-3 py-2">
                        <Badge className={TYPE_BADGE[t.type] || ""}>{t.type}</Badge>
                        {t.isVoided && (
                          <Badge className="ml-1 border-gray-200 bg-gray-100 text-gray-500">
                            voided
                          </Badge>
                        )}
                      </td>
                      <td className="px-3 py-2 text-gray-600">{t.description || "—"}</td>
                      <td
                        className={`px-3 py-2 text-right tabular-nums ${
                          t.amount < 0 ? "text-red-600" : "text-emerald-700"
                        }`}
                      >
                        {t.amount < 0 ? "−" : "+"}
                        {fmt(Math.abs(t.amount))}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {fmt(t.runningBalance)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {t.type === "deposit" && !t.isVoided && (
                          <PermissionGate anyOf={["accounting:dharauti:void"]}>
                            <VoidDepositButton transactionId={t.id} />
                          </PermissionGate>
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
    </div>
  );
}

export default function DharautiPage() {
  const [selected, setSelected] = useState<{ id: string; fullname: string } | null>(null);

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dharauti</h1>
            <p className="text-muted-foreground">
              Student security deposits — held as a liability (2150) until settled against
              dues, refunded, or forfeited. No interest is paid on the balance.
            </p>
          </div>
          <Link href="/admin/accounting/dharauti/report">
            <Button variant="outline">
              <PiggyBank className="mr-2 h-4 w-4" />
              Class / batch report
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22rem_1fr]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Find student</CardTitle>
            </CardHeader>
            <CardContent>
              <StudentSearchPanel
                onSelect={(id, fullname) => setSelected({ id, fullname })}
              />
            </CardContent>
          </Card>

          {selected ? (
            <StudentDharautiPanel studentUserId={selected.id} fullname={selected.fullname} />
          ) : (
            <Card>
              <CardContent className="flex h-64 items-center justify-center text-sm text-gray-400">
                Search and select a student to view or manage their dharauti.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
