"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Search, User, Loader2, Receipt, Printer, ChevronDown, ChevronUp,
  RefreshCw, Wallet, AlertCircle, TrendingDown, TrendingUp, Plus, Send,
  Award, Percent, DollarSign, CheckCircle2, XCircle, Banknote,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { AwardScholarshipSheet } from "./AwardScholarshipSheet";
import { FeeAdjustmentsPanel } from "./student-fees/FeeAdjustmentsPanel";
import { InstallmentSchedule } from "./student-fees/InstallmentSchedule";
import { useStudentFeeAccess } from "@/hooks/useStudentFeeLedger";
import { useFeeHeadOptions } from "@/hooks/useFeeHeads";
import { useAutoBilling } from "@/hooks/useAutoBilling";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import { durationLabel, formatRs, targetHeadsLabel } from "./scholarship-constants";
import {
  useRevokeScholarship,
  useScholarshipAccess,
  useStudentScholarships,
} from "@/hooks/useScholarships";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

import { accountingApi, type StudentAccountDetails, type CollectionInput, type ReceiptPaymentMethod, type AdmissionCandidate, type StudentScholarship } from "@/service/accounting/api";
import { EditScholarshipDatesSheet } from "./EditScholarshipDatesSheet";
import { formatBs, bsSuffix } from "../lib/bs-format";
import { PrintPreviewDialog } from "@/components/printing/PrintPreviewDialog";
import { mapReceiptToFeeBillData } from "@/lib/printing";
import type { SchoolBrand } from "@/lib/printing/types";
import {
  buildStudentSearchResults,
  STUDENT_SEARCH_MIN_LENGTH,
} from "./student-search-results";

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return `Rs ${Math.round(n).toLocaleString("en-IN")}`;
}

function useDebounce(value: string, delay = 350): string {
  const [d, setD] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setD(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return d;
}

// ── Expandable receipt row ─────────────────────────────────────────────────────

function ReceiptRow({
  receipt,
  studentName,
  admissionNo,
  studentId,
  ctx,
}: {
  receipt: StudentAccountDetails["receipts"][number];
  studentName: string;
  admissionNo: string;
  studentId: string;
  ctx?: { className?: string; sectionName?: string; batchName?: string; academicYear?: string };
}) {
  const [open, setOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const qc = useQueryClient();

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
      fullname: studentName,
      admissionNumber: admissionNo,
      classLabel: ctx?.className ?? "",
      sectionLabel: ctx?.sectionName,
      academicYear: ctx?.academicYear,
    },
    receipt,
    issuedAt: formatBs(receipt.paymentDate),
  });

  const voidMutation = useMutation({
    mutationFn: (reason: string | undefined) => {
      const id = receipt.id ?? receipt._id;
      return accountingApi.voidCollection(id, reason);
    },
    onSuccess: () => {
      toast.success("Receipt voided");
      qc.invalidateQueries({ queryKey: ["accounting", "student-account", studentId] });
      qc.invalidateQueries({ queryKey: ["accounting", "students"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleVoid = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (
      !confirm(
        `Void receipt ${receipt.receiptNo}? This reverses its charges, discount, and payment — only do this for a same-day data-entry mistake, not a real refund.`,
      )
    ) {
      return;
    }
    const reason = prompt("Reason for voiding (optional):");
    if (reason === null) return;
    voidMutation.mutate(reason || undefined);
  };

  return (
    <>
      <tr
        className={`border-b border-gray-50 hover:bg-gray-50/60 cursor-pointer transition-colors ${receipt.isVoided ? "opacity-50" : ""}`}
        onClick={() => setOpen((p) => !p)}
      >
        <td className="px-4 py-2.5 font-mono text-xs text-indigo-700 font-medium">
          <span className="flex items-center gap-1">
            {open ? <ChevronUp className="w-3 h-3 text-gray-400" /> : <ChevronDown className="w-3 h-3 text-gray-400" />}
            {receipt.receiptNo}
            {receipt.isVoided && (
              <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                VOIDED
              </span>
            )}
          </span>
        </td>
        <td className="px-4 py-2.5 text-xs text-gray-600">{formatBs(receipt.paymentDate)}</td>
        <td className="px-4 py-2.5 text-xs text-gray-600 capitalize">{receipt.paymentMethod.replace(/_/g, " ")}</td>
        <td className="px-4 py-2.5 text-right text-sm font-semibold text-emerald-700">{fmt(receipt.amountPaid)}</td>
        <td className={`px-4 py-2.5 text-right text-xs font-medium ${receipt.closingBalance > 0 ? "text-red-600" : "text-emerald-600"}`}>
          {receipt.closingBalance > 0 ? fmt(receipt.closingBalance) : "Cleared"}
        </td>
      </tr>
      {open && (
        <tr className="bg-gray-50/80 border-b border-gray-100">
          <td colSpan={5} className="px-4 py-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="font-semibold text-gray-500 uppercase tracking-wide mb-2">Fee Breakdown</p>
                <table className="w-full">
                  <tbody>
                    {receipt.lineItems.map((li, i) => (
                      <tr key={i} className="border-b border-gray-100 last:border-0">
                        <td className="py-1 text-gray-600">{li.lineType === "discount" ? "− " : ""}{li.label}</td>
                        <td className={`py-1 text-right font-mono ${li.lineType === "discount" ? "text-emerald-600" : ""}`}>
                          {li.lineType === "discount" ? "−" : ""}{fmt(li.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-gray-500 uppercase tracking-wide mb-2">Summary</p>
                <div className="flex justify-between text-gray-600"><span>Opening Balance</span><span className="font-mono">{fmt(receipt.openingBalance)}</span></div>
                {receipt.totalCharges > 0 && <div className="flex justify-between text-red-600"><span>+ Charges</span><span className="font-mono">{fmt(receipt.totalCharges)}</span></div>}
                {receipt.totalDiscounts > 0 && <div className="flex justify-between text-emerald-600"><span>− Discounts</span><span className="font-mono">{fmt(receipt.totalDiscounts)}</span></div>}
                <div className="flex justify-between font-medium border-t border-gray-200 pt-1"><span>Total Payable</span><span className="font-mono">{fmt(receipt.totalPayable)}</span></div>
                <div className="flex justify-between text-emerald-700 font-semibold"><span>Paid</span><span className="font-mono">{fmt(receipt.amountPaid)}</span></div>
                <div className={`flex justify-between font-bold border-t border-gray-200 pt-1 ${receipt.closingBalance > 0 ? "text-red-600" : "text-emerald-600"}`}>
                  <span>Closing Balance</span><span className="font-mono">{receipt.closingBalance > 0 ? fmt(receipt.closingBalance) + " due" : "Cleared"}</span>
                </div>
                {receipt.notes && <p className="text-gray-400 pt-1 border-t border-gray-100">Note: {receipt.notes}</p>}
                {receipt.isVoided && (
                  <p className="text-red-500 pt-1 border-t border-gray-100">
                    Voided{receipt.voidReason ? `: ${receipt.voidReason}` : ""}
                  </p>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-3">
              {!receipt.isVoided && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={handleVoid}
                  disabled={voidMutation.isPending}
                >
                  {voidMutation.isPending ? "Voiding..." : "Void"}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1.5"
                onClick={(e) => {
                  e.stopPropagation();
                  setPrintOpen(true);
                }}
              >
                <Printer className="w-3 h-3" /> Print Fee Bill
              </Button>
            </div>
          </td>
        </tr>
      )}
      <PrintPreviewDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        kind="feeBill"
        data={feeBillData}
      />
    </>
  );
}

// ── Ledger timeline item ───────────────────────────────────────────────────────

function LedgerRow({ entry }: { entry: StudentAccountDetails["ledgerEntries"][number] }) {
  const icons: Record<string, React.ReactNode> = {
    charge: <TrendingUp className="w-3 h-3 text-red-500" />,
    discount: <TrendingDown className="w-3 h-3 text-emerald-500" />,
    payment: <Wallet className="w-3 h-3 text-blue-500" />,
    adjustment: <AlertCircle className="w-3 h-3 text-amber-500" />,
    refund: <Banknote className="w-3 h-3 text-purple-500" />,
  };
  const colors: Record<string, string> = {
    charge: "text-red-600", discount: "text-emerald-600", payment: "text-blue-600", adjustment: "text-amber-600", refund: "text-purple-600",
  };
  return (
    <tr className="border-b border-gray-50 last:border-0 hover:bg-gray-50/40 transition-colors">
      <td className="px-4 py-2.5">
        <span className="flex items-center gap-1 text-xs text-gray-500">{icons[entry.entryType]}{formatBs(entry.entryDate)}</span>
      </td>
      <td className="px-4 py-2.5 text-xs text-gray-700">{entry.description}</td>
      <td className={`px-4 py-2.5 text-right text-xs font-mono font-medium ${colors[entry.entryType]}`}>
        {entry.entryType === "payment" || entry.entryType === "discount" ? "−" : "+"}
        {fmt(entry.amount)}
      </td>
      <td className={`px-4 py-2.5 text-right text-xs font-mono ${entry.runningBalance > 0 ? "text-red-500" : "text-emerald-600"}`}>
        {entry.runningBalance > 0 ? fmt(entry.runningBalance) : "Cleared"}
      </td>
    </tr>
  );
}

// ── Add Payment Sheet ─────────────────────────────────────────────────────────

function AddPaymentSheet({
  studentId,
  onClose,
}: {
  studentId: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<ReceiptPaymentMethod>("cash");
  const [notes, setNotes] = useState("");

  const PAY_METHODS_SIMPLE = [
    { value: "cash", label: "Cash" }, { value: "bank_transfer", label: "Bank Transfer" },
    { value: "upi", label: "UPI" }, { value: "card", label: "Card" },
    { value: "online", label: "Online" }, { value: "other", label: "Other" },
  ];

  const { mutate, isPending } = useMutation({
    mutationFn: () => {
      const paid = parseFloat(amount);
      if (!paid || paid <= 0) throw new Error("Please enter amount");
      const payload: CollectionInput = { studentUserId: studentId, amountPaid: paid, paymentMethod: method, notes: notes || undefined };
      return accountingApi.recordCollection(payload);
    },
    onSuccess: () => {
      toast.success("Payment recorded!");
      queryClient.invalidateQueries({ queryKey: ["accounting", "student-account", studentId] });
      queryClient.invalidateQueries({ queryKey: ["accounting", "students"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/30" onClick={onClose} />
      <div className="w-80 bg-white shadow-2xl flex flex-col">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <p className="font-semibold text-sm">Add Payment</p>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-lg leading-none">×</button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Amount (Rs) <span className="text-red-500">*</span></Label>
            <Input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} className="h-10 text-lg" placeholder="0" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Method</Label>
            <Select value={method} onValueChange={(v: ReceiptPaymentMethod) => setMethod(v)}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>{PAY_METHODS_SIMPLE.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Note</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="text-sm" />
          </div>
        </div>
        <div className="p-4 border-t border-gray-100">
          <Button onClick={() => mutate()} disabled={isPending || !amount} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Receipt className="w-4 h-4" />} Record Payment
          </Button>
        </div>
      </div>
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = {
  REVOKED: "Revoked",
  EXPIRED: "Expired",
  CONSUMED: "Fully used",
};

const isYearCredit = (award: StudentScholarship) =>
  award.durationType === "ONE_TIME" && Boolean(award.academicYearId);

const canRevoke = (award: StudentScholarship) =>
  award.status === "ACTIVE" || (award.status === "CONSUMED" && isYearCredit(award));

/** Year credits take back everything they applied; others ask whether to reverse this month onward. */
const confirmReversal = (award: StudentScholarship): string | undefined => {
  if (isYearCredit(award)) {
    return confirm(
      "Also take back the credit already applied to this student's charges?\n\nOK = take it back, Cancel = keep what was applied and drop the unused rest."
    )
      ? "admission"
      : undefined;
  }
  return confirm(
    "Also take back discounts already given from this month onward?\n\nOK = reverse them, Cancel = keep them and stop future discounts only."
  )
    ? currentMonthKey()
    : undefined;
};

const currentMonthKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// ── Student detail view ────────────────────────────────────────────────────────

type DetailTab = "ledger" | "schedule" | "receipts" | "adjustments" | "scholarships";

const TAB_LABEL: Record<DetailTab, string> = {
  ledger: "Ledger",
  schedule: "Schedule",
  receipts: "Receipts",
  adjustments: "Credits",
  scholarships: "Scholarships",
};

function StudentDetailView({ studentId, onCreateAdmission }: { studentId: string; onCreateAdmission?: () => void }) {
  const [tab, setTab] = useState<DetailTab>("ledger");
  const [showPaymentSheet, setShowPaymentSheet] = useState(false);
  const [showAwardSheet, setShowAwardSheet] = useState(false);
  const [editDatesAward, setEditDatesAward] = useState<StudentScholarship | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["accounting", "student-account", studentId],
    queryFn: () => accountingApi.getStudentAccount(studentId),
    staleTime: 60_000,
  });

  const scholarshipAccess = useScholarshipAccess();
  const { data: scholarships = [], isLoading: isScholarshipsLoading } =
    useStudentScholarships(studentId, scholarshipAccess.canView);
  const revokeMutation = useRevokeScholarship(studentId);
  const feeAccess = useStudentFeeAccess();
  const { labelOf: headLabelOf } = useFeeHeadOptions();
  const autoBilling = useAutoBilling();
  const { data: yearsData } = useAcademicYears({ status: "all" });
  const yearTitleOf = useMemo(() => {
    const titles = new Map<string, string>(
      (yearsData?.data ?? []).map((y: { id: string; title: string }) => [y.id, y.title]),
    );
    return (id?: string | null) => (id && titles.get(id)) || "academic year";
  }, [yearsData]);
  const visibleTabs = useMemo(
    () =>
      (["ledger", "schedule", "receipts", "adjustments", "scholarships"] as const).filter(
        (t) =>
          (t !== "scholarships" || scholarshipAccess.canView) &&
          (t !== "schedule" || autoBilling) &&
          ((t !== "schedule" && t !== "adjustments") || feeAccess.canView),
      ),
    [scholarshipAccess.canView, feeAccess.canView, autoBilling],
  );
  const activeTab: DetailTab = visibleTabs.includes(tab as (typeof visibleTabs)[number]) ? tab : "ledger";
  const studentName = data?.student.fullname ?? "";
  const admissionNo = data?.admission?.admissionNo;
  const adjustmentStudent = useMemo(
    () => ({ id: studentId, name: studentName, admissionNo }),
    [studentId, studentName, admissionNo],
  );

  if (isLoading) return (
    <div className="flex items-center justify-center py-20">
      <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
    </div>
  );
  if (isError || !data) return (
    <div className="flex flex-col items-center py-16 text-gray-400 gap-3">
      <p className="text-sm">Failed to load account details</p>
      <Button size="sm" variant="outline" onClick={() => refetch()}><RefreshCw className="w-3 h-3 mr-2" />Retry</Button>
    </div>
  );

  const { student, admission, ledgerEntries, receipts } = data;
  const balance = admission?.currentBalance ?? 0;

  return (
    <>
      {showPaymentSheet && (
        <AddPaymentSheet studentId={student._id} onClose={() => setShowPaymentSheet(false)} />
      )}
      {showAwardSheet && (
        <AwardScholarshipSheet studentId={student._id} onClose={() => setShowAwardSheet(false)} />
      )}
      {editDatesAward && (
        <EditScholarshipDatesSheet
          studentId={student._id}
          award={editDatesAward}
          onClose={() => setEditDatesAward(null)}
        />
      )}

      {/* Student header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
              <User className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">{student.fullname}</p>
              <p className="text-xs text-gray-400">{student.phone}{student.email ? ` · ${student.email}` : ""}</p>
              {admission && (
                <p className="text-xs text-gray-400 font-mono mt-0.5">
                  {admission.admissionNo} · {formatBs(admission.admissionDate)}
                </p>
              )}
              {admission && admission.batchId && typeof admission.batchId !== "string" ? (
                <p className="text-[11px] text-gray-400 mt-0.5">{admission.batchId.name}</p>
              ) : null}
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[10px] text-gray-400">Due</p>
            <p className={`text-2xl font-bold ${balance > 0 ? "text-red-600" : "text-emerald-600"}`}>
              {fmt(balance)}
            </p>
          </div>
        </div>

        {/* Stats row */}
        {admission && (
          <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-gray-100 text-center text-xs">
            <div>
              <p className="text-gray-400">Total Charges</p>
              <p className="font-semibold text-gray-800">{fmt(admission.totalCharges)}</p>
            </div>
            <div>
              <p className="text-gray-400">Paid</p>
              <p className="font-semibold text-emerald-700">{fmt(admission.totalPaid)}</p>
            </div>
            <div>
              <p className="text-gray-400">Discounts</p>
              <p className="font-semibold text-amber-700">{fmt(admission.totalDiscounts)}</p>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2 mt-3">
          <Button
            size="sm"
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white h-8 text-xs gap-1"
            onClick={() => setShowPaymentSheet(true)}
            disabled={!admission}
          >
            <Plus className="w-3.5 h-3.5" /> {admission ? "Add Payment" : "No Active Admission"}
          </Button>
          {student.email && (
            <a
              href={`mailto:${student.email}?subject=Fee Reminder&body=Dear ${student.fullname},%0A%0AYour pending fee balance is ${fmt(balance)}.%0A%0APlease pay at your earliest convenience.`}
              className="flex items-center gap-1 px-3 py-1.5 rounded-md border text-xs font-medium hover:bg-gray-50 transition-colors text-gray-700 h-8"
            >
              <Send className="w-3.5 h-3.5" /> Reminder
            </a>
          )}
        </div>
        {!admission && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 space-y-2">
            <p className="text-xs text-amber-800">
              This student exists in MIS but has no active fee account yet.
            </p>
            {onCreateAdmission && (
              <button
                type="button"
                onClick={onCreateAdmission}
                className="w-full rounded-md bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 transition-colors"
              >
                Create Admission →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Tab header */}
      <div className="flex border-b border-gray-100 bg-gray-50/50">
        {visibleTabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2.5 text-xs font-medium transition-colors ${activeTab === t ? "text-indigo-600 border-b-2 border-indigo-500 bg-white" : "text-gray-500 hover:text-gray-700"}`}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="overflow-auto flex-1">
        {activeTab === "ledger" ? (
          ledgerEntries.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">No ledger entries</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Date</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Description</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Amount</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Balance</th>
                </tr>
              </thead>
              <tbody>
                {ledgerEntries.map((e) => (
                  <LedgerRow key={e._id} entry={e} />
                ))}
              </tbody>
            </table>
          )
        ) : activeTab === "schedule" ? (
          <InstallmentSchedule studentId={studentId} />
        ) : activeTab === "adjustments" ? (
          <FeeAdjustmentsPanel
            student={adjustmentStudent}
            advanceCredit={data.balance.advanceCredit}
            hasAdmission={Boolean(admission)}
          />
        ) : activeTab === "scholarships" ? (
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-gray-600">Active & past scholarships</p>
              {scholarshipAccess.canManage && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1"
                  onClick={() => setShowAwardSheet(true)}
                >
                  <Award className="w-3.5 h-3.5" /> Award New
                </Button>
              )}
            </div>
            {isScholarshipsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
              </div>
            ) : scholarships.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Award className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-xs">No scholarships assigned yet.</p>
              </div>
            ) : (
              scholarships.map((award) => (
                <div
                  key={award.id}
                  className="rounded-lg border border-gray-200 p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {award.scheme?.name ?? "Unknown scheme"}
                      </p>
                      {award.scheme && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Badge className="text-[10px] bg-violet-100 text-violet-700">
                            {award.scheme.discountType === "PERCENTAGE"
                              ? `${award.scheme.discountValue}%`
                              : `Rs ${award.scheme.discountValue.toLocaleString()}`}{" "}
                            off {targetHeadsLabel(award.scheme.targetHeads, headLabelOf)}
                          </Badge>
                        </div>
                      )}
                    </div>
                    {award.status === "ACTIVE" ? (
                      <span className="flex items-center gap-1 text-[11px] text-emerald-600 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Active
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] text-gray-400 shrink-0">
                        <XCircle className="w-3.5 h-3.5" />{" "}
                        {STATUS_LABEL[award.status] ?? award.status}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-gray-400 space-y-0.5">
                    <p>
                      {isYearCredit(award)
                        ? `Year credit · ${yearTitleOf(award.academicYearId)}`
                        : durationLabel(award.durationType)}
                    </p>
                    {award.durationType === "ONE_TIME" ? (
                      award.scheme && (
                        <p>
                          Used {formatRs(award.appliedAmount)} of {formatRs(award.scheme.discountValue)}
                        </p>
                      )
                    ) : (
                      <>
                        <p>From: {new Date(award.validFrom).toLocaleDateString()}{bsSuffix(award.validFrom)}</p>
                        <p>
                          Until:{" "}
                          {award.validUntil
                            ? `${new Date(award.validUntil).toLocaleDateString()}${bsSuffix(award.validUntil)}`
                            : "graduation"}
                        </p>
                      </>
                    )}
                    {award.remarks && <p>Note: {award.remarks}</p>}
                    {award.revokeReason && <p>Revoke reason: {award.revokeReason}</p>}
                  </div>
                  {canRevoke(award) && scholarshipAccess.canManage && (
                    <div className="flex gap-1">
                      {award.status === "ACTIVE" && award.durationType !== "ONE_TIME" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-[11px] text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 px-2"
                          onClick={() => setEditDatesAward(award)}
                        >
                          Edit dates
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-[11px] text-red-500 hover:text-red-700 hover:bg-red-50 px-2"
                        onClick={() => {
                          const reason = prompt("Reason for revoking (optional):");
                          if (reason === null) return;
                          revokeMutation.mutate({
                            id: award.id,
                            reason: reason || undefined,
                            reverseBilledFrom: confirmReversal(award),
                          });
                        }}
                        disabled={revokeMutation.isPending}
                      >
                        Revoke
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        ) : (
          receipts.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">No receipts</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Receipt No.</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Date (BS)</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Method</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Amount</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Due</th>
                </tr>
              </thead>
              <tbody>
                {receipts.map((r) => {
                  const getRefName = (ref: any) => (typeof ref === "string" ? ref : ref?.name || "");
                  const ctx = admission
                    ? {
                        className: getRefName((admission as any).classId),
                        sectionName: getRefName((admission as any).sectionId),
                        batchName: getRefName((admission as any).batchId),
                        academicYear: (admission as any).academicYear,
                      }
                    : undefined;
                  return <ReceiptRow key={r._id} receipt={r} studentName={student.fullname} admissionNo={admission?.admissionNo ?? ""} studentId={studentId} ctx={ctx} />;
                })}
              </tbody>
            </table>
          )
        )}
      </div>
    </>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function StudentAccountManagement({
  initialStudentId,
  onNavigateToAdmission,
}: {
  initialStudentId?: string;
  onNavigateToAdmission?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(initialStudentId ?? null);
  const trimmedQuery = query.trim();
  const search = useDebounce(trimmedQuery);
  const canSearch = search.length >= STUDENT_SEARCH_MIN_LENGTH;

  // Apply preselection when parent navigates here from an admission
  useEffect(() => {
    if (initialStudentId) setSelected(initialStudentId);
  }, [initialStudentId]);

  // Always-on: students pending admission (isActive=false) — tiny, targeted query
  const { data: pendingData, isLoading: pendingLoading } = useQuery({
    queryKey: ["accounting", "admission-candidates", "pending"],
    queryFn: () => accountingApi.listAdmissionCandidates(undefined, { pendingOnly: true }),
    staleTime: 60_000,
  });
  const pendingStudents: AdmissionCandidate[] = pendingData ?? [];

  // On-demand: full student search triggered by typing
  const { data: searchData, isLoading: searchLoading } = useQuery({
    queryKey: ["accounting", "students", search],
    queryFn: () => accountingApi.listStudents({ search: search || undefined }),
    enabled: canSearch,
    placeholderData: (previous) => previous,
    staleTime: 60_000,
  });
  const searchResults = useMemo(() => buildStudentSearchResults(searchData), [searchData]);

  // Pending student IDs that already show in search results (avoid duplicates)
  const searchStudentIds = useMemo(
    () => new Set(searchResults.map((r) => r.studentId)),
    [searchResults]
  );

  return (
    <div className="flex gap-4 h-[calc(100vh-10rem)] max-w-5xl">
      {/* Left: student list */}
      <div className="w-72 shrink-0 flex flex-col bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-3 border-b border-gray-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <Input
              placeholder="Search student..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-8 h-8 text-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Pending admission section — always visible without search */}
          {!canSearch && (
            <>
              {pendingLoading ? (
                <div className="flex items-center justify-center py-6 text-gray-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
              ) : pendingStudents.length > 0 ? (
                <>
                  <div className="px-3 py-1.5 bg-amber-50 border-b border-amber-100">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                      Pending Admission · {pendingStudents.length}
                    </p>
                  </div>
                  {pendingStudents.map((student) => (
                    <button
                      key={student._id}
                      onClick={() => setSelected(student._id)}
                      className={`w-full text-left px-3 py-2.5 border-b border-amber-100 bg-amber-50/40 hover:bg-amber-50 transition-colors ${selected === student._id ? "border-l-2 border-l-amber-500 bg-amber-50" : ""}`}
                    >
                      <p className="font-medium text-sm text-gray-900 truncate">{student.fullname}</p>
                      <div className="flex items-center justify-between mt-0.5 gap-2">
                        <p className="text-[10px] text-gray-500 truncate">
                          {student.phone}
                          {student.className ? ` · ${student.className}` : ""}
                        </p>
                        <span className="text-[10px] font-medium text-amber-700 shrink-0">Pending</span>
                      </div>
                    </button>
                  ))}
                </>
              ) : (
                <p className="text-center text-gray-400 text-xs py-6">No students pending admission</p>
              )}
              <div className="px-3 py-1.5 bg-gray-50 border-b border-t border-gray-100">
                <p className="text-[10px] text-gray-400">Type to search all students</p>
              </div>
            </>
          )}

          {/* Search results */}
          {canSearch && (
            <>
              {searchLoading ? (
                <div className="flex items-center justify-center py-10 text-gray-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
              ) : searchResults.length === 0 && pendingStudents.filter((s) => !searchStudentIds.has(s._id)).length === 0 ? (
                <p className="text-center text-gray-400 text-xs py-8">No students found</p>
              ) : (
                <>
                  {searchResults.map((result) =>
                    result.kind === "account" ? (
                      <button
                        key={result.account.admissionId}
                        onClick={() => setSelected(result.studentId)}
                        className={`w-full text-left px-3 py-2.5 border-b border-gray-50 hover:bg-indigo-50/40 transition-colors ${selected === result.studentId ? "bg-indigo-50 border-l-2 border-l-indigo-500" : ""}`}
                      >
                        <p className="font-medium text-sm text-gray-900 truncate">
                          {result.account.student.fullname}
                        </p>
                        <div className="flex items-center justify-between mt-0.5">
                          <p className="text-[10px] text-gray-400 truncate">
                            {result.account.className}
                            {result.account.sectionName ? ` · ${result.account.sectionName}` : ""}
                          </p>
                          <span className={`text-[10px] font-medium ${result.account.currentBalance > 0 ? "text-red-500" : "text-emerald-600"}`}>
                            {result.account.currentBalance > 0 ? fmt(result.account.currentBalance) : "✓"}
                          </span>
                        </div>
                        {result.account.batchName && (
                          <p className="text-[10px] text-gray-400 mt-0.5 truncate">{result.account.batchName}</p>
                        )}
                      </button>
                    ) : (
                      <button
                        key={result.student._id}
                        onClick={() => setSelected(result.studentId)}
                        className={`w-full text-left px-3 py-2.5 border-b border-amber-100 bg-amber-50/40 hover:bg-amber-50 transition-colors ${selected === result.studentId ? "border-l-2 border-l-amber-500" : ""}`}
                      >
                        <p className="font-medium text-sm text-gray-900 truncate">{result.student.fullname}</p>
                        <div className="flex items-center justify-between mt-0.5 gap-2">
                          <p className="text-[10px] text-gray-500 truncate">
                            {result.student.phone} · @{result.student.username}
                          </p>
                          <span className="text-[10px] font-medium text-amber-700">No account</span>
                        </div>
                      </button>
                    )
                  )}
                  {/* Pending students not already in search results */}
                  {pendingStudents.filter((s) => !searchStudentIds.has(s._id)).map((student) => (
                    <button
                      key={`pending-${student._id}`}
                      onClick={() => setSelected(student._id)}
                      className={`w-full text-left px-3 py-2.5 border-b border-amber-100 bg-amber-50/40 hover:bg-amber-50 transition-colors ${selected === student._id ? "border-l-2 border-l-amber-500" : ""}`}
                    >
                      <p className="font-medium text-sm text-gray-900 truncate">{student.fullname}</p>
                      <div className="flex items-center justify-between mt-0.5 gap-2">
                        <p className="text-[10px] text-gray-500 truncate">{student.phone}</p>
                        <span className="text-[10px] font-medium text-amber-700">Pending</span>
                      </div>
                    </button>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* Right: detail */}
      <div className="flex-1 flex flex-col bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {selected ? (
          <StudentDetailView studentId={selected} onCreateAdmission={onNavigateToAdmission} />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center gap-2">
            <User className="w-10 h-10 text-gray-200" />
            <p className="font-medium text-gray-400 text-sm">Select a student</p>
            <p className="text-xs text-gray-300">Pick a student from the list on the left</p>
          </div>
        )}
      </div>
    </div>
  );
}
