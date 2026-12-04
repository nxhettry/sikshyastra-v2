"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Search,
  User,
  Loader2,
  Receipt,
  Printer,
  CheckCircle,
  Banknote,
  Building,
  Smartphone,
  CreditCard,
  Globe,
  MoreHorizontal,
  X,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  accountingApi,
  type CollectionInput,
  type ReceiptPaymentMethod,
  type StudentAccountDetails,
} from "@/service/accounting/api";
import { formatBs } from "../lib/bs-format";
import { PrintPreviewDialog } from "@/components/printing/PrintPreviewDialog";
import { mapReceiptToFeeBillData } from "@/lib/printing";
import type { SchoolBrand } from "@/lib/printing/types";
import {
  buildStudentSearchResults,
  STUDENT_SEARCH_MIN_LENGTH,
  type StudentSearchResult,
} from "./student-search-results";

const PAY_METHODS: {
  value: ReceiptPaymentMethod;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  requiresRef: boolean;
}[] = [
  { value: "cash", label: "Cash", icon: Banknote, requiresRef: false },
  {
    value: "bank_transfer",
    label: "Bank Transfer",
    icon: Building,
    requiresRef: true,
  },
  { value: "upi", label: "UPI", icon: Smartphone, requiresRef: true },
  { value: "card", label: "Card", icon: CreditCard, requiresRef: true },
  { value: "online", label: "Online", icon: Globe, requiresRef: true },
  { value: "other", label: "Other", icon: MoreHorizontal, requiresRef: false },
];

function fmt(n: number) {
  return `Rs ${Math.round(n).toLocaleString("en-IN")}`;
}

// ── Debounce hook ─────────────────────────────────────────────────────────────

function useDebounce(value: string, delay = 350): string {
  const [d, setD] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setD(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return d;
}

// ── Student search panel ───────────────────────────────────────────────────────

function StudentSearch({
  onSelect,
}: {
  onSelect: (result: StudentSearchResult) => void;
}) {
  const [query, setQuery] = useState("");
  const trimmedQuery = query.trim();
  const search = useDebounce(trimmedQuery);
  const { data, isLoading } = useQuery({
    queryKey: ["accounting", "students", search],
    queryFn: () => accountingApi.listStudents({ search: search || undefined }),
    enabled: search.length >= STUDENT_SEARCH_MIN_LENGTH,
    placeholderData: (previous) => previous,
    staleTime: 30_000,
  });
  const results = useMemo(() => buildStudentSearchResults(data), [data]);
  const canSearch = search.length >= STUDENT_SEARCH_MIN_LENGTH;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search by name, phone, or admission no..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9 h-10"
        />
      </div>
      {canSearch && isLoading && (
        <div className="flex items-center justify-center py-8 gap-2 text-gray-400 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Searching...
        </div>
      )}
      {!canSearch && (
        <p className="text-center text-gray-400 text-sm py-6">
          Type at least {STUDENT_SEARCH_MIN_LENGTH} characters to search
        </p>
      )}
      {canSearch && !isLoading && results.length === 0 && (
        <p className="text-center text-gray-400 text-sm py-6">
          No students found
        </p>
      )}
      <div className="space-y-1.5 max-h-[calc(100vh-20rem)] overflow-y-auto pr-1">
        {results.map((result) =>
          result.kind === "account" ? (
            <button
              key={result.account.admissionId}
              onClick={() => onSelect(result)}
              className="w-full rounded-xl border border-gray-100 bg-white hover:border-indigo-200 hover:bg-indigo-50/30 transition-all p-3 text-left group"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-sm text-gray-900">
                    {result.account.student.fullname}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {result.account.className}
                    {result.account.sectionName
                      ? ` · ${result.account.sectionName}`
                      : ""}{" "}
                    · <span className="font-mono">{result.account.admissionNo}</span>
                  </p>
                  {result.account.batchName ? (
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      {result.account.batchName}
                    </p>
                  ) : null}
                </div>
                <span
                  className={`shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                    result.account.currentBalance > 0
                      ? "bg-red-50 text-red-700 border-red-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }`}
                >
                  {result.account.currentBalance > 0
                    ? fmt(result.account.currentBalance) + " due"
                    : "Cleared"}
                </span>
              </div>
            </button>
          ) : (
            <button
              key={result.student._id}
              onClick={() => onSelect(result)}
              className="w-full rounded-xl border border-amber-100 bg-amber-50/60 hover:border-amber-200 hover:bg-amber-50 transition-all p-3 text-left group"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-sm text-gray-900">
                    {result.student.fullname}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    {result.student.phone} · @{result.student.username}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-full border border-amber-200 bg-white text-amber-700">
                  No account
                </span>
              </div>
            </button>
          ),
        )}
      </div>
    </div>
  );
}

// ── Receipt success view ───────────────────────────────────────────────────────

interface ReceiptResult {
  receipt: {
    receiptNo: string;
    paymentDate: string;
    paymentMethod: string;
    amountPaid: number;
    openingBalance: number;
    totalCharges: number;
    totalDiscounts: number;
    totalPayable: number;
    closingBalance: number;
    lineItems: {
      headKey: string;
      label: string;
      amount: number;
      lineType: "charge" | "discount";
    }[];
    schoolSnapshot: {
      schoolName: string;
      schoolNamePrefix?: string;
      address?: string;
      phone?: string;
      email?: string;
      pan?: string;
      registrationNo?: string;
      logoUrl?: string;
      receiptFooter?: string;
    };
    notes?: string;
  };
  admission: { admissionNo: string; currentBalance: number; className?: string; sectionName?: string; batchName?: string; academicYear?: string };
  student: { fullname: string; phone: string };
  ctx?: { className?: string; sectionName?: string; batchName?: string; academicYear?: string };
}

function ReceiptView({
  result,
  onNew,
}: {
  result: ReceiptResult;
  onNew: () => void;
}) {
  const { receipt, student, admission } = result;
  const [printOpen, setPrintOpen] = useState(false);

  const ctx = result.ctx || {
    className: admission.className,
    sectionName: admission.sectionName,
    batchName: admission.batchName,
    academicYear: admission.academicYear,
  };
  const school: SchoolBrand = {
    schoolName: receipt.schoolSnapshot.schoolName,
    schoolNamePrefix: receipt.schoolSnapshot.schoolNamePrefix,
    address: receipt.schoolSnapshot.address,
    phone: receipt.schoolSnapshot.phone,
    email: receipt.schoolSnapshot.email,
    pan: receipt.schoolSnapshot.pan,
    registrationNo: receipt.schoolSnapshot.registrationNo,
    logoUrl: receipt.schoolSnapshot.logoUrl,
    receiptFooter: receipt.schoolSnapshot.receiptFooter,
  };
  const feeBillData = mapReceiptToFeeBillData({
    school,
    student: {
      fullname: student.fullname,
      admissionNumber: admission.admissionNo,
      classLabel: ctx.className ?? "",
      sectionLabel: ctx.sectionName,
      academicYear: ctx.academicYear,
    },
    receipt,
    issuedAt: formatBs(receipt.paymentDate),
  });

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center">
        <CheckCircle className="w-9 h-9 text-emerald-500 mx-auto mb-1" />
        <p className="font-bold text-emerald-900">
          {fmt(receipt.amountPaid)} received!
        </p>
        <p className="text-emerald-700 text-xs">{student.fullname}</p>
      </div>

      <div className="rounded-xl border border-gray-100 bg-white p-4 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">Receipt No.</span>
          <span className="font-mono font-bold text-indigo-700">
            {receipt.receiptNo}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Date (BS)</span>
          <span>{formatBs(receipt.paymentDate)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Payment Method</span>
          <span className="capitalize">
            {receipt.paymentMethod.replace(/_/g, " ")}
          </span>
        </div>
        <div className="border-t border-gray-100 pt-2 space-y-1">
          {receipt.lineItems.map((li, i) => (
            <div key={i} className="flex justify-between text-xs">
              <span
                className={li.lineType === "discount" ? "text-emerald-700" : ""}
              >
                {li.lineType === "discount" ? "− " : ""}
                {li.label}
              </span>
              <span
                className={li.lineType === "discount" ? "text-emerald-700" : ""}
              >
                {li.lineType === "discount" ? "−" : ""}
                {fmt(li.amount)}
              </span>
            </div>
          ))}
        </div>
        <div className="border-t border-gray-100 pt-2 flex justify-between font-semibold">
          <span>Paid</span>
          <span className="text-emerald-700">{fmt(receipt.amountPaid)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">Remaining Balance</span>
          <span
            className={
              receipt.closingBalance > 0
                ? "text-amber-700 font-medium"
                : "text-emerald-700 font-medium"
            }
          >
            {receipt.closingBalance > 0
              ? fmt(receipt.closingBalance) + " due"
              : "Cleared"}
          </span>
        </div>
      </div>

      <div className="flex gap-3">
        <Button
          variant="outline"
          className="flex-1 gap-1.5"
          onClick={() => setPrintOpen(true)}
        >
          <Printer className="w-4 h-4" /> Print Fee Bill
        </Button>
        <Button
          className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5"
          onClick={onNew}
        >
          <Receipt className="w-4 h-4" /> New Payment
        </Button>
      </div>
      <PrintPreviewDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        kind="feeBill"
        data={feeBillData}
      />
    </div>
  );
}

// ── Payment form ──────────────────────────────────────────────────────────────

function PaymentForm({
  selected,
  studentDetails,
  loadingDetails,
  onCancel,
  onSuccess,
}: {
  selected: StudentSearchResult;
  studentDetails?: StudentAccountDetails;
  loadingDetails: boolean;
  onCancel: () => void;
  onSuccess: (result: ReceiptResult) => void;
}) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<ReceiptPaymentMethod>("cash");
  const [notes, setNotes] = useState("");
  const [target, setTarget] = useState<string>("auto");

  const account = selected.kind === "account" ? selected.account : null;
  const fallbackStudent =
    selected.kind === "account" ? selected.account.student : selected.student;
  const studentName =
    studentDetails?.student.fullname ?? fallbackStudent.fullname;
  const studentPhone =
    studentDetails?.student.phone ?? fallbackStudent.phone;
  const admission = studentDetails?.admission ?? null;
  // Authoritative figures come from the server-derived balance.
  const serverBalance = studentDetails?.balance;
  const balance =
    serverBalance?.currentBalance ??
    admission?.currentBalance ??
    account?.currentBalance ??
    0;
  const advanceCredit = serverBalance?.advanceCredit ?? 0;
  const dueBuckets = (serverBalance?.buckets ?? []).filter((b) => b.due > 0);
  const paid = parseFloat(amount) || 0;

  const { mutate, isPending } = useMutation({
    mutationFn: async () => {
      if (!admission) throw new Error("No active admission found for this student");
      if (!paid || paid <= 0) throw new Error("Please enter payment amount");
      const payload: CollectionInput = {
        studentUserId: selected.studentId,
        amountPaid: paid,
        paymentMethod: method,
        notes: notes.trim() || undefined,
        allocationTarget: target,
      };
      return accountingApi.recordCollection(payload);
    },
    onSuccess: (res: any) => {
      toast.success(`${fmt(paid)} recorded successfully!`);
      queryClient.invalidateQueries({ queryKey: ["accounting", "students"] });
      queryClient.invalidateQueries({
        queryKey: ["accounting", "student-account", selected.studentId],
      });
      const getRefName = (ref: any) => (typeof ref === "string" ? ref : ref?.name || "");
      const adm: any = res.admission || admission || {};
      const ctx = {
        className: getRefName(adm.classId) || account?.className || getRefName(studentDetails?.admission?.classId as any),
        sectionName: getRefName(adm.sectionId) || account?.sectionName || getRefName(studentDetails?.admission?.sectionId as any),
        batchName: getRefName(adm.batchId) || account?.batchName,
        academicYear: adm.academicYear || (studentDetails?.admission as any)?.academicYear || account?.academicYear,
      };
      onSuccess({
        receipt: res.receipt,
        admission: { ...res.admission, ...ctx },
        student: {
          fullname: studentName,
          phone: studentPhone,
        },
        ctx,
      } as any);
    },
    onError: (err: Error) =>
      toast.error(err.message || "Failed to record payment"),
  });

  return (
    <div className="space-y-4">
      {/* Student header card */}
      <div className="rounded-xl bg-slate-50 border border-gray-100 p-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
            <User className="w-4 h-4 text-indigo-600" />
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">{studentName}</p>
            {account ? (
              <>
                <p className="text-[11px] text-gray-400">
                  {account.className}
                  {account.sectionName ? ` · ${account.sectionName}` : ""} ·{" "}
                  <span className="font-mono">{account.admissionNo}</span>
                </p>
                {account.batchName ? (
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    {account.batchName}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="text-[11px] text-gray-400">{studentPhone}</p>
            )}
            {!loadingDetails && admission && (
              <div className="flex gap-3 mt-1 text-[11px]">
                <span className="text-gray-400">
                  Total:{" "}
                  <span className="text-gray-700 font-medium">
                    {fmt(admission.totalCharges)}
                  </span>
                </span>
                <span className="text-gray-400">
                  Paid:{" "}
                  <span className="text-emerald-700 font-medium">
                    {fmt(admission.totalPaid)}
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[10px] text-gray-400">Due</p>
          <p
            className={`text-xl font-bold ${balance > 0 ? "text-red-600" : "text-emerald-600"}`}
          >
            {fmt(balance)}
          </p>
          {advanceCredit > 0 && (
            <p className="text-[10px] text-emerald-600 font-medium mt-0.5">
              Advance: {fmt(advanceCredit)}
            </p>
          )}
        </div>
      </div>

      {!loadingDetails && !admission && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          No active admission or fee account exists for this student yet. Create the admission first, then collect payment.
        </div>
      )}

      {/* Amount input */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-gray-700">
          Payment Amount (Rs) <span className="text-red-500">*</span>
        </Label>
        <Input
          type="number"
          min={0}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={balance > 0 ? String(balance) : "0"}
          className="h-11 text-lg font-semibold"
        />
        {balance > 0 && (
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setAmount(String(balance))}
              className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-indigo-100 text-xs font-medium text-gray-700 hover:text-indigo-700 transition-colors"
            >
              Full {fmt(balance)}
            </button>
            {balance >= 2000 && (
              <button
                onClick={() => setAmount(String(Math.round(balance / 2)))}
                className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-indigo-100 text-xs font-medium text-gray-700 hover:text-indigo-700 transition-colors"
              >
                Half {fmt(Math.round(balance / 2))}
              </button>
            )}
            {[1000, 500].map((n) =>
              n < balance ? (
                <button
                  key={n}
                  onClick={() => setAmount(String(n))}
                  className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-indigo-100 text-xs font-medium text-gray-700 hover:text-indigo-700 transition-colors"
                >
                  Rs {n.toLocaleString("en-IN")}
                </button>
              ) : null,
            )}
          </div>
        )}
        {paid > 0 && balance > 0 && paid < balance && (
          <p className="text-xs text-amber-600">
            Remaining: {fmt(balance - paid)}
          </p>
        )}
        {paid >= balance && balance > 0 && paid > 0 && (
          <p className="text-xs text-emerald-600">
            ✓ Full fee balance will be cleared
          </p>
        )}
      </div>

      {/* Allocation target — which bucket this payment settles */}
      {dueBuckets.length > 0 && (
        <div className="space-y-2">
          <Label className="text-xs font-medium text-gray-700">
            Apply Payment To
          </Label>
          <Select value={target} onValueChange={setTarget}>
            <SelectTrigger className="h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Oldest unpaid first (auto)</SelectItem>
              {dueBuckets.map((b) => (
                <SelectItem key={b.period} value={b.period}>
                  {b.label} — {fmt(b.due)} due
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-[11px] text-gray-400">
            Any amount beyond the selected dues is kept as advance credit.
          </p>
        </div>
      )}

      {/* Payment method grid */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-gray-700">
          Payment Method
        </Label>
        <div className="grid grid-cols-3 gap-2">
          {PAY_METHODS.map((m) => {
            const Icon = m.icon;
            const sel = method === m.value;
            return (
              <button
                key={m.value}
                onClick={() => setMethod(m.value)}
                className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-xs font-medium transition-all ${
                  sel
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-gray-200 text-gray-500 hover:border-gray-300"
                }`}
              >
                <Icon className="w-4 h-4" />
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-gray-700">
          Notes (Optional)
        </Label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Payment note..."
          className="text-sm"
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-1">
        <Button
          variant="outline"
          onClick={onCancel}
          className="w-10 px-0 shrink-0"
        >
          <X className="w-4 h-4" />
        </Button>
        <Button
          onClick={() => mutate()}
          disabled={isPending || paid <= 0 || !admission}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Recording...
            </>
          ) : (
            <>
              <Receipt className="w-4 h-4" /> Record Payment
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export function PaymentCollection() {
  const [selected, setSelected] = useState<StudentSearchResult | null>(null);
  const [receipt, setReceipt] = useState<ReceiptResult | null>(null);

  const { data: studentDetails, isLoading: loadingDetails } = useQuery({
    queryKey: ["accounting", "student-account", selected?.studentId],
    queryFn: () => accountingApi.getStudentAccount(selected!.studentId),
    enabled: !!selected && !receipt,
    staleTime: 30_000,
  });

  const handleNew = () => {
    setSelected(null);
    setReceipt(null);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-5 gap-5 max-w-5xl">
      {/* Left — search */}
      <div className="xl:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-3">
        <p className="text-sm font-semibold text-gray-800">Find Student</p>
        <StudentSearch
          onSelect={(a) => {
            setSelected(a);
            setReceipt(null);
          }}
        />
      </div>

      {/* Right — form / receipt / empty */}
      <div className="xl:col-span-3 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        {receipt ? (
          <ReceiptView result={receipt} onNew={handleNew} />
        ) : selected ? (
          <>
            <p className="text-sm font-semibold text-gray-800 mb-4">
              Payment Details
            </p>
            <PaymentForm
              selected={selected}
              studentDetails={studentDetails}
              loadingDetails={loadingDetails}
              onCancel={handleNew}
              onSuccess={setReceipt}
            />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center gap-2">
            <Receipt className="w-10 h-10 text-gray-200" />
            <p className="font-medium text-gray-400 text-sm">
              Select a student
            </p>
            <p className="text-xs text-gray-300">
              Search and select a student from the left panel
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
