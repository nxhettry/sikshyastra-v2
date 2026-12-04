"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Loader2,
  Printer,
  Receipt,
  CreditCard,
  Banknote,
  Building,
  Smartphone,
  Globe,
  MoreHorizontal,
  CheckCircle,
  X,
  User,
  MessageSquare,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  accountingApi,
  type AnnualStatementData,
  type ProFormaInvoiceData,
  type ReceiptPaymentMethod,
  type StudentAccountDetails,
  type StudentAccountListItem,
} from "@/service/accounting/api";
import { YearSelect } from "@/components/YearSelect";
import type { YearOption } from "@/hooks/useYearOptions";
import { formatBs, formatBsMonthLabel } from "@/app/admin/accounting/lib/bs-format";
import { PrintPreviewDialog } from "@/components/printing/PrintPreviewDialog";
import { mapReceiptToFeeBillData } from "@/lib/printing";
import { renderSchoolIdentityHtml } from "@/lib/school-name";
import { formatClassLabel } from "@/lib/class-label";
import { printWindowWhenReady } from "@/lib/print-when-ready";
import { invoicePeriodText } from "@/lib/billing-period";
import type { SchoolBrand } from "@/lib/printing/types";

// ── Types ─────────────────────────────────────────────────────────────────────

type MonthStatus = "not_billed" | "billed" | "partial" | "paid";

interface MonthData {
  month: string;
  monthLabel: string;
  charges: number;
  discounts: number;
  paid: number;
  balance: number;
  status: MonthStatus;
  monthReceipts: StudentAccountDetails["receipts"];
  chargeEntries: StudentAccountDetails["ledgerEntries"];
}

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
    lineItems: { headKey: string; label: string; amount: number; lineType: "charge" | "discount" }[];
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
  admission: { admissionNo: string; currentBalance: number };
  student: { fullname: string; classLabel?: string; sectionLabel?: string };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatMonthLabel(month: string): string {
  return formatBsMonthLabel(month);
}

// Reads server-derived period buckets (the single source of truth) and maps
// the monthly ones into the timeline. The one-time "admission" bucket is
// surfaced on the Student Ledger / Fee Bills / Collect Payment screens, not in
// this month-by-month view. Newest month first.
function buildTimeline(details: StudentAccountDetails): MonthData[] {
  const { ledgerEntries, receipts } = details;
  const monthBuckets = (details.balance?.buckets ?? []).filter(
    (b) => !b.isAdmission
  );

  // Associate receipts with a month via the payment entry's billingMonth tag.
  const receiptById = new Map(receipts.map((r) => [r._id, r]));
  const receiptsByPeriod = new Map<string, StudentAccountDetails["receipts"]>();
  for (const e of ledgerEntries) {
    if (e.entryType !== "payment" || !e.receiptId) continue;
    const period = (e.metadata as Record<string, unknown> | undefined)
      ?.billingMonth as string | undefined;
    if (!period) continue;
    const receipt = receiptById.get(e.receiptId);
    if (!receipt) continue;
    if (!receiptsByPeriod.has(period)) receiptsByPeriod.set(period, []);
    receiptsByPeriod.get(period)!.push(receipt);
  }

  return monthBuckets
    .map(
      (b): MonthData => ({
        month: b.period,
        monthLabel: b.label,
        charges: b.charges,
        discounts: b.discounts,
        paid: b.paid,
        balance: b.due,
        status: b.status,
        monthReceipts: receiptsByPeriod.get(b.period) ?? [],
        chargeEntries: ledgerEntries.filter(
          (e) =>
            e.entryType === "charge" &&
            (e.metadata as Record<string, unknown> | undefined)
              ?.billingMonth === b.period
        ),
      })
    )
    .reverse();
}

const fmt = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

// ── Print utilities ───────────────────────────────────────────────────────────

const escapeHtml = (value: string | undefined) => {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

function buildProFormaHtml(invoices: ProFormaInvoiceData[]): string {
  const currencyFmt = (v: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "NPR",
      minimumFractionDigits: 2,
    }).format(v || 0);

  const monthLabel = (billingMonth: string) => formatBsMonthLabel(billingMonth);

  const pages = invoices
    .map((inv) => {
      const chargeRows = inv.currentCharges
        .map(
          (l) =>
            `<tr><td>${escapeHtml(l.label)}</td><td class="right">${escapeHtml(currencyFmt(l.amount))}</td></tr>`
        )
        .join("");
      const discountRows = inv.currentDiscounts
        .map(
          (l) =>
            `<tr><td>${escapeHtml(l.label)} (Discount)</td><td class="right red">(${escapeHtml(currencyFmt(l.amount))})</td></tr>`
        )
        .join("");
      const paymentRows = inv.currentPayments
        .map(
          (l) =>
            `<tr><td>Payment Received</td><td class="right red">(${escapeHtml(currencyFmt(l.amount))})</td></tr>`
        )
        .join("");

      return `
<div class="page">
  <div class="header">
    <div>
      ${renderSchoolIdentityHtml(inv.school, escapeHtml)}
      <p class="muted">${escapeHtml(inv.school.address)}${inv.school.phone ? ` | ${escapeHtml(inv.school.phone)}` : ""}${inv.school.email ? ` | ${escapeHtml(inv.school.email)}` : ""}</p>
      ${inv.school.pan ? `<p class="muted">PAN: ${escapeHtml(inv.school.pan)}${inv.school.registrationNo ? ` | Reg: ${escapeHtml(inv.school.registrationNo)}` : ""}</p>` : ""}
    </div>
    <div class="bill-label">
      <strong>FEE BILL</strong><br/>
      <span class="muted">${escapeHtml(invoicePeriodText(inv, monthLabel))}</span>
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <div class="box-label">Student</div>
      <div class="box-val">${escapeHtml(inv.student.fullname)}</div>
      <div class="box-sub">Class: ${escapeHtml(formatClassLabel(inv.student.className, inv.student.sectionName))}${inv.student.rollNumber ? ` &nbsp;|&nbsp; Roll: ${escapeHtml(inv.student.rollNumber)}` : ""}</div>
      <div class="box-sub">Adm. No: ${escapeHtml(inv.student.admissionNo)}</div>
    </div>
    <div class="box">
      <div class="box-label">Guardian</div>
      <div class="box-val">${escapeHtml(inv.student.guardianName) || "—"}</div>
      ${inv.student.guardianPhone ? `<div class="box-sub">Phone: ${escapeHtml(inv.student.guardianPhone)}</div>` : ""}
    </div>
  </div>
  <table>
    <thead><tr><th>Description</th><th class="right">Amount (NPR)</th></tr></thead>
    <tbody>
      <tr class="section-row"><td colspan="2">Previous Balance</td></tr>
      <tr><td>Arrears brought forward</td><td class="right ${inv.previousArrears > 0 ? "bold" : ""}">${escapeHtml(currencyFmt(inv.previousArrears))}</td></tr>
      ${inv.currentCharges.length > 0 ? `<tr class="section-row"><td colspan="2">Current Month Charges</td></tr>${chargeRows}` : ""}
      ${inv.currentDiscounts.length > 0 || inv.currentPayments.length > 0 ? `<tr class="section-row"><td colspan="2">Deductions This Month</td></tr>${discountRows}${paymentRows}` : ""}
    </tbody>
    <tfoot>
      <tr class="total-row">
        <td><strong>Total Payable</strong></td>
        <td class="right"><strong>${escapeHtml(currencyFmt(inv.totalPayable))}</strong></td>
      </tr>
    </tfoot>
  </table>
  <p class="footer">Please pay at the school accounts office. Thank you.</p>
</div>`;
    })
    .join('<div class="page-break"></div>');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>Monthly Fee Bills</title>
  <style>
    @page { size: A4; margin: 18mm 16mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, sans-serif; font-size: 13px; color: #111; margin: 0; }
    .page { padding: 0; }
    .page-break { page-break-after: always; height: 0; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #222; padding-bottom: 10px; margin-bottom: 14px; }
    .header h1 { font-size: 18px; margin: 0 0 3px; }
    .bill-label { text-align: right; font-size: 15px; }
    .muted { color: #555; font-size: 11px; margin: 2px 0; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
    .box { border: 1px solid #ddd; padding: 10px; border-radius: 4px; }
    .box-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #888; margin-bottom: 3px; }
    .box-val { font-weight: 600; font-size: 14px; }
    .box-sub { font-size: 11px; color: #555; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th, td { padding: 7px 9px; border: 1px solid #ddd; }
    th { background: #f5f5f5; font-size: 11px; text-transform: uppercase; }
    .section-row td { background: #f9f9f9; font-weight: 600; font-size: 11px; color: #555; padding: 5px 9px; }
    .right { text-align: right; }
    .red { color: #c0392b; }
    .bold { font-weight: 700; }
    .total-row td { background: #eef; font-size: 14px; border-top: 2px solid #222; }
    .footer { font-size: 11px; color: #777; margin-top: 10px; text-align: center; }
    @media print { .page-break { page-break-after: always; } }
  </style>
</head>
<body>${pages}</body>
</html>`;
}

function openProFormaWindow(invoices: ProFormaInvoiceData[]) {
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) {
    toast.error("Popup blocked — please allow popups to print bills");
    return;
  }
  win.document.open();
  win.document.write(buildProFormaHtml(invoices));
  win.document.close();
  void printWindowWhenReady(win);
}

function buildAnnualStatementHtml(data: AnnualStatementData): string {
  const currencyFmt = (v: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "NPR",
      minimumFractionDigits: 2,
    }).format(v || 0);

  const rows = data.buckets
    .map(
      (b) => `
<tr>
  <td>${escapeHtml(b.label)}</td>
  <td class="right">${escapeHtml(currencyFmt(b.charges))}</td>
  <td class="right ${b.discounts > 0 ? "green" : ""}">${b.discounts > 0 ? `(${escapeHtml(currencyFmt(b.discounts))})` : "—"}</td>
  <td class="right ${b.paid > 0 ? "green" : ""}">${b.paid > 0 ? escapeHtml(currencyFmt(b.paid)) : "—"}</td>
  <td class="right ${b.due > 0 ? "red bold" : ""}">${b.due > 0 ? escapeHtml(currencyFmt(b.due)) : "—"}</td>
</tr>`
    )
    .join("");

  const s = data.summary;

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><title>Annual Statement</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, sans-serif; font-size: 13px; color: #111; margin: 0; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #222; padding-bottom: 10px; margin-bottom: 14px; }
  .header h1 { font-size: 20px; margin: 0 0 3px; }
  .label { text-align: right; }
  .label .title { font-size: 16px; font-weight: 700; color: #1e3a5f; }
  .muted { color: #555; font-size: 11px; margin: 2px 0; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
  .box { border: 1px solid #ddd; padding: 10px; border-radius: 4px; background: #fafafa; }
  .box-label { font-size: 10px; text-transform: uppercase; letter-spacing: .5px; color: #888; margin-bottom: 4px; }
  .box-val { font-weight: 600; font-size: 14px; }
  .box-sub { font-size: 11px; color: #555; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
  th, td { padding: 7px 9px; border: 1px solid #ddd; }
  th { background: #f0f0f0; font-size: 11px; text-transform: uppercase; }
  .right { text-align: right; } .red { color: #b91c1c; } .green { color: #15803d; } .bold { font-weight: 700; }
  .total-row td { background: #f8f8f8; font-weight: 700; border-top: 2px solid #333; }
  .footer { font-size: 11px; color: #999; margin-top: 14px; border-top: 1px solid #ddd; padding-top: 8px; }
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style></head><body>
  <div class="header">
    <div>
      ${renderSchoolIdentityHtml(data.school, escapeHtml)}
      <p class="muted">${escapeHtml(data.school.address)}${data.school.phone ? ` | ${escapeHtml(data.school.phone)}` : ""}${data.school.email ? ` | ${escapeHtml(data.school.email)}` : ""}</p>
      ${data.school.pan ? `<p class="muted">PAN: ${escapeHtml(data.school.pan)}</p>` : ""}
    </div>
    <div class="label">
      <div class="title">ANNUAL STATEMENT</div>
      <div class="muted">${escapeHtml(data.academicYear)}</div>
      <div class="muted">Adm. No: ${escapeHtml(data.student.admissionNo)}</div>
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <div class="box-label">Student</div>
      <div class="box-val">${escapeHtml(data.student.fullname)}</div>
      <div class="box-sub">Class: ${escapeHtml(formatClassLabel(data.student.className, data.student.sectionName))}${data.student.rollNumber ? ` | Roll: ${escapeHtml(data.student.rollNumber)}` : ""}</div>
    </div>
    <div class="box">
      <div class="box-label">Guardian</div>
      <div class="box-val">${escapeHtml(data.student.guardianName) || "—"}</div>
      ${data.student.guardianPhone ? `<div class="box-sub">Phone: ${escapeHtml(data.student.guardianPhone)}</div>` : ""}
    </div>
  </div>
  <table>
    <thead><tr><th>Particulars</th><th class="right">Charged</th><th class="right">Discount</th><th class="right">Paid</th><th class="right">Due</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr class="total-row">
        <td>Total</td>
        <td class="right">${escapeHtml(currencyFmt(s.totalCharges))}</td>
        <td class="right green">${s.totalDiscounts > 0 ? `(${escapeHtml(currencyFmt(s.totalDiscounts))})` : "—"}</td>
        <td class="right green">${escapeHtml(currencyFmt(s.totalPaid))}</td>
        <td class="right red">${escapeHtml(currencyFmt(s.totalDue))}</td>
      </tr>
    </tfoot>
  </table>
  ${s.advanceCredit > 0 ? `<p class="muted">Advance credit on account: <strong class="green">${escapeHtml(currencyFmt(s.advanceCredit))}</strong></p>` : ""}
  <p class="footer">Paid this year: ${escapeHtml(currencyFmt(s.totalPaid))} · Outstanding: ${escapeHtml(currencyFmt(s.totalDue))}. Please settle dues at the school accounts office.</p>
</body></html>`;
}

async function openAnnualStatement(studentId: string) {
  try {
    const data = await accountingApi.getAnnualStatement(studentId);
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) {
      toast.error("Popup blocked — please allow popups to print");
      return;
    }
    win.document.open();
    win.document.write(buildAnnualStatementHtml(data));
    win.document.close();
    void printWindowWhenReady(win);
  } catch {
    toast.error("Failed to generate annual statement");
  }
}

// ── Payment method constants ───────────────────────────────────────────────────

const PAY_METHODS: {
  value: ReceiptPaymentMethod;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "bank_transfer", label: "Bank Transfer", icon: Building },
  { value: "upi", label: "UPI", icon: Smartphone },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "online", label: "Online", icon: Globe },
  { value: "other", label: "Other", icon: MoreHorizontal },
];

// ── StatusBadge ───────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: MonthStatus }) {
  const map: Record<MonthStatus, { label: string; cls: string }> = {
    not_billed: {
      label: "Not Billed",
      cls: "bg-gray-100 text-gray-500 border-gray-200",
    },
    billed: {
      label: "Unpaid",
      cls: "bg-red-50 text-red-700 border-red-200",
    },
    partial: {
      label: "Partial",
      cls: "bg-amber-50 text-amber-700 border-amber-200",
    },
    paid: {
      label: "Paid",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
  };
  const { label, cls } = map[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${cls}`}
    >
      {label}
    </span>
  );
}

// ── TakePaymentModal ──────────────────────────────────────────────────────────

function TakePaymentModal({
  invoice,
  onClose,
  onDone,
}: {
  invoice: ProFormaInvoiceData;
  onClose: () => void;
  onDone: (result: ReceiptResult) => void;
}) {
  const queryClient = useQueryClient();

  // Per-month balance: charges − discounts − already paid this month.
  // Deliberately ignore invoice.totalPayable and previousArrears — those are
  // cumulative across all months and produce confusing/negative numbers here.
  const monthCharges = invoice.currentCharges.reduce((s, c) => s + c.amount, 0);
  const monthDiscounts = invoice.currentDiscounts.reduce((s, d) => s + d.amount, 0);
  const monthAlreadyPaid = invoice.currentPayments.reduce((s, p) => s + p.amount, 0);
  const balance = Math.max(0, monthCharges - monthDiscounts - monthAlreadyPaid);

  const [amount, setAmount] = useState(balance > 0 ? String(balance) : "");
  const [method, setMethod] = useState<ReceiptPaymentMethod>("cash");
  const [notes, setNotes] = useState("");
  const paid = parseFloat(amount) || 0;

  const { mutate, isPending } = useMutation({
    mutationFn: async () => {
      if (!paid || paid <= 0) throw new Error("Please enter a payment amount");
      return accountingApi.recordCollection({
        studentUserId: invoice.student.id,
        amountPaid: paid,
        paymentMethod: method,
        notes: notes.trim() || undefined,
        billingMonth: invoice.billingMonth,
      });
    },
    onSuccess: (res: any) => {
      toast.success(`${fmt(paid)} recorded for ${invoice.student.fullname}`);
      queryClient.invalidateQueries({
        queryKey: ["student-timeline", invoice.student.id],
      });
      queryClient.invalidateQueries({ queryKey: ["billing-students"] });
      onDone({
        receipt: res.receipt,
        admission: res.admission,
        student: {
          fullname: invoice.student.fullname,
          classLabel: invoice.student.className,
          sectionLabel: invoice.student.sectionName,
        },
      });
    },
    onError: (err: Error) =>
      toast.error(err.message || "Failed to record payment"),
  });

  return (
    <div className="space-y-5">
      {/* Student header */}
      <div className="rounded-lg bg-slate-50 border border-gray-100 p-3 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
            <User className="w-4 h-4 text-indigo-600" />
          </div>
          <div>
            <p className="font-semibold text-sm text-gray-900">
              {invoice.student.fullname}
            </p>
            <p className="text-[11px] text-gray-400">
              {invoice.student.className}
              {invoice.student.sectionName
                ? ` / ${invoice.student.sectionName}`
                : ""}
              {invoice.student.rollNumber
                ? ` · Roll ${invoice.student.rollNumber}`
                : ""}
              {" · "}
              <span className="font-mono">{invoice.student.admissionNo}</span>
            </p>
            <p className="text-[11px] text-indigo-500 font-medium mt-0.5">
              {invoicePeriodText(invoice, formatMonthLabel)}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[10px] text-gray-400">Total Due</p>
          <p
            className={`text-lg font-bold ${balance > 0 ? "text-red-600" : "text-emerald-600"}`}
          >
            {fmt(balance)}
          </p>
        </div>
      </div>

      {/* Breakdown table */}
      <div className="rounded-lg border border-gray-100 overflow-hidden text-sm">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                Description
              </th>
              <th className="px-3 py-2 text-right text-xs font-medium text-gray-500">
                Amount
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {invoice.currentCharges.map((c, i) => (
              <tr key={i}>
                <td className="px-3 py-2 text-gray-600">{c.label}</td>
                <td className="px-3 py-2 text-right">{fmt(c.amount)}</td>
              </tr>
            ))}
            {invoice.currentDiscounts.map((d, i) => (
              <tr key={i}>
                <td className="px-3 py-2 text-emerald-700">
                  − {d.label} (Scholarship)
                </td>
                <td className="px-3 py-2 text-right text-emerald-700">
                  −{fmt(d.amount)}
                </td>
              </tr>
            ))}
            {monthAlreadyPaid > 0 && (
              <tr>
                <td className="px-3 py-2 text-emerald-700">− Already paid</td>
                <td className="px-3 py-2 text-right text-emerald-700">
                  −{fmt(monthAlreadyPaid)}
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-200 bg-gray-50">
              <td className="px-3 py-2.5 font-semibold">
                {monthAlreadyPaid > 0 ? "Remaining Balance" : "Total Payable"}
              </td>
              <td
                className={`px-3 py-2.5 text-right font-bold ${balance > 0 ? "text-red-700" : "text-emerald-700"}`}
              >
                {balance > 0 ? fmt(balance) : "Cleared"}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Amount */}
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
              type="button"
              onClick={() => setAmount(String(balance))}
              className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-indigo-100 text-xs font-medium text-gray-700 hover:text-indigo-700 transition-colors"
            >
              Full {fmt(balance)}
            </button>
            {balance >= 2000 && (
              <button
                type="button"
                onClick={() => setAmount(String(Math.round(balance / 2)))}
                className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-indigo-100 text-xs font-medium text-gray-700 hover:text-indigo-700 transition-colors"
              >
                Half {fmt(Math.round(balance / 2))}
              </button>
            )}
          </div>
        )}
        {paid > 0 && balance > 0 && paid < balance && (
          <p className="text-xs text-amber-600">
            Remaining after payment: {fmt(balance - paid)}
          </p>
        )}
      </div>

      {/* Method grid */}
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
                type="button"
                onClick={() => setMethod(m.value)}
                className={`flex flex-col items-center gap-1.5 rounded-lg border p-2.5 text-xs font-medium transition-all ${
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
          onClick={onClose}
          className="w-10 px-0 shrink-0"
        >
          <X className="w-4 h-4" />
        </Button>
        <Button
          onClick={() => mutate()}
          disabled={isPending || paid <= 0}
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

// ── PaymentReceiptView ────────────────────────────────────────────────────────

function PaymentReceiptView({
  result,
  onClose,
}: {
  result: ReceiptResult;
  onClose: () => void;
}) {
  const { receipt, student, admission } = result;
  const [printOpen, setPrintOpen] = useState(false);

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
      classLabel: student.classLabel ?? "",
      sectionLabel: student.sectionLabel,
    },
    receipt,
    issuedAt: formatBs(receipt.paymentDate),
  });

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center">
        <CheckCircle className="w-9 h-9 text-emerald-500 mx-auto mb-1" />
        <p className="font-bold text-emerald-900">{fmt(receipt.amountPaid)} received!</p>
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
          <span className="text-gray-500">Method</span>
          <span className="capitalize">
            {receipt.paymentMethod.replace(/_/g, " ")}
          </span>
        </div>
        <div className="border-t border-gray-100 pt-2 space-y-1">
          {receipt.lineItems.map((li, i) => (
            <div key={i} className="flex justify-between text-xs">
              <span className={li.lineType === "discount" ? "text-emerald-700" : ""}>
                {li.lineType === "discount" ? "− " : ""}
                {li.label}
              </span>
              <span className={li.lineType === "discount" ? "text-emerald-700" : ""}>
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
          onClick={onClose}
        >
          Done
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

// ── SendMessageModal ──────────────────────────────────────────────────────────

function SendMessageModal({
  phone,
  name,
  month,
  balance,
  onClose,
}: {
  phone: string;
  name: string;
  month: string;
  balance: number;
  onClose: () => void;
}) {
  const defaultMsg = balance > 0
    ? `Dear Parent/Guardian of ${name}, your fee for ${formatMonthLabel(month)} is due. Outstanding balance: ${fmt(balance)}. Please pay at the school accounts office.`
    : `Dear Parent/Guardian of ${name}, your fee for ${formatMonthLabel(month)} has been paid. Thank you.`;
  const [message, setMessage] = useState(defaultMsg);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Send Message</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="rounded-lg bg-blue-50 border border-blue-100 px-3 py-2 text-sm">
            <p className="text-xs text-blue-500 font-medium mb-0.5">Recipient</p>
            <p className="font-medium text-gray-900">{name}</p>
            <p className="text-gray-500 font-mono text-xs">{phone}</p>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-gray-700">Message</Label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              className="text-sm"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(message);
                  toast.success("Message copied to clipboard");
                }
                onClose();
              }}
            >
              Copy Message
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── MonthRow ─────────────────────────────────────────────────────────────────

function MonthRow({
  data,
  studentId,
  studentName,
  admissionNo,
  studentPhone,
  className,
  sectionName,
  academicYear,
  onOpenPayment,
}: {
  data: MonthData;
  studentId: string;
  studentName: string;
  admissionNo: string;
  studentPhone: string;
  className?: string;
  sectionName?: string;
  academicYear?: string;
  onOpenPayment: (invoice: ProFormaInvoiceData) => void;
}) {
  const [loadingPay, setLoadingPay] = useState(false);
  const [loadingBill, setLoadingBill] = useState(false);
  const [showSms, setShowSms] = useState(false);
  const [printReceipt, setPrintReceipt] = useState<MonthData["monthReceipts"][number] | null>(null);

  const printFeeBillData = printReceipt
    ? mapReceiptToFeeBillData({
        school: {
          schoolName: printReceipt.schoolSnapshot.schoolName,
          schoolNamePrefix: printReceipt.schoolSnapshot.schoolNamePrefix,
          address: printReceipt.schoolSnapshot.address,
          phone: printReceipt.schoolSnapshot.phone,
          email: printReceipt.schoolSnapshot.email,
          pan: printReceipt.schoolSnapshot.pan,
          registrationNo: printReceipt.schoolSnapshot.registrationNo,
          logoUrl: printReceipt.schoolSnapshot.logoUrl,
          receiptFooter: printReceipt.schoolSnapshot.receiptFooter,
        },
        student: {
          fullname: studentName,
          admissionNumber: admissionNo,
          classLabel: className ?? "",
          sectionLabel: sectionName,
          academicYear,
        },
        receipt: printReceipt,
        issuedAt: formatBs(printReceipt.paymentDate),
      })
    : null;

  const handleTakePayment = async () => {
    setLoadingPay(true);
    try {
      const inv = await accountingApi.getStudentProFormaInvoice(
        studentId,
        data.month
      );
      onOpenPayment(inv);
    } catch {
      toast.error("Failed to load invoice");
    } finally {
      setLoadingPay(false);
    }
  };

  const handlePrintBill = async () => {
    setLoadingBill(true);
    try {
      const inv = await accountingApi.getStudentProFormaInvoice(
        studentId,
        data.month
      );
      openProFormaWindow([inv]);
    } catch {
      toast.error("Failed to load invoice");
    } finally {
      setLoadingBill(false);
    }
  };

  const isCurrentOrPastMonth = (() => {
    const now = new Date();
    const cur = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    return data.month <= cur;
  })();

  return (
    <>
      <tr className="hover:bg-white/80 transition-colors">
        {/* Month */}
        <td className="px-4 py-2.5">
          <span className="text-sm font-medium text-gray-800">
            {formatMonthLabel(data.month)}
          </span>
        </td>

        {/* Status */}
        <td className="px-4 py-2.5">
          <StatusBadge status={data.status} />
        </td>

        {/* Charges */}
        <td className="px-4 py-2.5 text-right">
          {data.charges > 0 ? (
            <div className="space-y-0.5">
              <div className="text-sm">{fmt(data.charges)}</div>
              {data.discounts > 0 && (
                <div className="text-xs text-emerald-600">
                  −{fmt(data.discounts)} disc.
                </div>
              )}
            </div>
          ) : (
            <span className="text-gray-400 text-sm">—</span>
          )}
        </td>

        {/* Paid this month */}
        <td className="px-4 py-2.5 text-right">
          {data.paid > 0 ? (
            <span className="text-sm text-emerald-600 font-medium">
              {fmt(data.paid)}
            </span>
          ) : (
            <span className="text-gray-400 text-sm">—</span>
          )}
        </td>

        {/* Per-month balance */}
        <td className="px-4 py-2.5 text-right">
          <span
            className={`text-sm font-semibold ${
              data.balance > 0 ? "text-red-600" : "text-emerald-600"
            }`}
          >
            {data.balance > 0 ? fmt(data.balance) + " due" : data.charges > 0 ? "Cleared" : "—"}
          </span>
        </td>

        {/* Actions */}
        <td className="px-4 py-2.5">
          <div className="flex items-center justify-end gap-1">
            {/* Record Payment — shown for any current/past month that isn't fully paid */}
            {isCurrentOrPastMonth &&
              data.status !== "paid" && (
                <Button
                  size="sm"
                  className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-2"
                  disabled={loadingPay}
                  onClick={handleTakePayment}
                >
                  {loadingPay ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Receipt className="h-3 w-3" />
                  )}
                  Pay
                </Button>
              )}

            {/* Print Bill — always shown for billed months */}
            {(data.charges > 0 || isCurrentOrPastMonth) && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1 px-2"
                disabled={loadingBill}
                onClick={handlePrintBill}
              >
                {loadingBill ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <FileText className="h-3 w-3" />
                )}
                Bill
              </Button>
            )}

            {/* Print Receipt(s) — shown if payment was made this month; one
                button per receipt when a month has more than one payment. */}
            {data.monthReceipts.map((r) => (
              <Button
                key={r._id}
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1 px-2"
                onClick={() => setPrintReceipt(r)}
              >
                <Printer className="h-3 w-3" />
                {data.monthReceipts.length > 1 ? r.receiptNo : "Receipt"}
              </Button>
            ))}

            {/* Send Message */}
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={() => setShowSms(true)}
              title="Send message to guardian"
            >
              <MessageSquare className="h-3 w-3" />
            </Button>
          </div>
        </td>
      </tr>

      {showSms && (
        <SendMessageModal
          phone={studentPhone}
          name={studentName}
          month={data.month}
          balance={data.balance}
          onClose={() => setShowSms(false)}
        />
      )}

      {printFeeBillData && (
        <PrintPreviewDialog
          open={!!printReceipt}
          onOpenChange={(open) => !open && setPrintReceipt(null)}
          kind="feeBill"
          data={printFeeBillData}
        />
      )}
    </>
  );
}

// ── StudentTimeline ───────────────────────────────────────────────────────────

function StudentTimeline({
  studentId,
  account,
  onOpenPayment,
}: {
  studentId: string;
  account: StudentAccountListItem;
  onOpenPayment: (invoice: ProFormaInvoiceData) => void;
}) {
  const { data: details, isLoading, isError, refetch } = useQuery({
    queryKey: ["student-timeline", studentId],
    queryFn: () => accountingApi.getStudentAccount(studentId),
    staleTime: 30_000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8 gap-2 text-gray-400 text-sm border-t border-gray-100 bg-gray-50/50">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading timeline...
      </div>
    );
  }

  if (isError || !details) {
    return (
      <div className="flex items-center justify-center gap-3 py-6 border-t border-gray-100 bg-red-50/30">
        <AlertCircle className="h-4 w-4 text-red-400" />
        <span className="text-sm text-red-600">Failed to load timeline</span>
        <Button size="sm" variant="outline" onClick={() => refetch()}>
          <RefreshCw className="h-3 w-3 mr-1" /> Retry
        </Button>
      </div>
    );
  }

  if (!details.admission) {
    return (
      <div className="flex items-center justify-center py-6 text-sm text-gray-400 border-t border-gray-100 bg-gray-50/30">
        No active admission found for this student.
      </div>
    );
  }

  const timeline = buildTimeline(details);
  const admissionNo = details.admission.admissionNo;

  const totalCharged = timeline.reduce((s, m) => s + m.charges, 0);
  const totalPaid = timeline.reduce((s, m) => s + m.paid, 0);
  const totalDiscounts = timeline.reduce((s, m) => s + m.discounts, 0);

  return (
    <div className="border-t border-gray-100">
      {/* Per-student actions */}
      <div className="flex justify-end gap-2 px-4 py-2 bg-gray-50/40 border-b border-gray-100">
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs gap-1.5 px-2.5"
          onClick={() => openAnnualStatement(studentId)}
        >
          <FileText className="h-3 w-3" />
          Annual Statement
        </Button>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-4 divide-x divide-gray-100 bg-gray-50/70 border-b border-gray-100 text-center">
        <div className="px-3 py-2">
          <p className="text-[10px] text-gray-400 uppercase tracking-wide">
            Total Charged
          </p>
          <p className="text-sm font-semibold text-gray-800">
            {fmt(totalCharged)}
          </p>
        </div>
        <div className="px-3 py-2">
          <p className="text-[10px] text-gray-400 uppercase tracking-wide">
            Discounts
          </p>
          <p className="text-sm font-semibold text-emerald-600">
            {fmt(totalDiscounts)}
          </p>
        </div>
        <div className="px-3 py-2">
          <p className="text-[10px] text-gray-400 uppercase tracking-wide">
            Total Paid
          </p>
          <p className="text-sm font-semibold text-emerald-600">
            {fmt(totalPaid)}
          </p>
        </div>
        <div className="px-3 py-2">
          <p className="text-[10px] text-gray-400 uppercase tracking-wide">
            Balance Due
          </p>
          <p
            className={`text-sm font-semibold ${details.admission.currentBalance > 0 ? "text-red-600" : "text-emerald-600"}`}
          >
            {fmt(details.admission.currentBalance)}
          </p>
        </div>
      </div>

      {/* Month timeline table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50/60 border-b border-gray-100">
              <th className="px-4 py-2 text-left text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                Month
              </th>
              <th className="px-4 py-2 text-left text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                Status
              </th>
              <th className="px-4 py-2 text-right text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                Charges
              </th>
              <th className="px-4 py-2 text-right text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                Paid
              </th>
              <th className="px-4 py-2 text-right text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                Balance
              </th>
              <th className="px-4 py-2 text-right text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {timeline.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-6 text-center text-sm text-gray-400"
                >
                  No billing history found for this student.
                </td>
              </tr>
            ) : (
              timeline.map((monthData) => (
                <MonthRow
                  key={monthData.month}
                  data={monthData}
                  studentId={studentId}
                  studentName={account.student.fullname}
                  admissionNo={admissionNo}
                  studentPhone={account.student.phone}
                  className={account.className}
                  sectionName={account.sectionName}
                  academicYear={account.academicYear}
                  onOpenPayment={onOpenPayment}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {details.resolvedFeeRule === null && (
        <div className="flex items-center gap-2 px-4 py-3 bg-amber-50 border-t border-amber-100 text-sm text-amber-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          No fee rule is configured for this student&apos;s class. Monthly billing will
          be skipped until a fee rule is set up under Fee Setup.
        </div>
      )}
    </div>
  );
}

// ── StudentAccordionRow ────────────────────────────────────────────────────────

function StudentAccordionRow({
  account,
  onOpenPayment,
}: {
  account: StudentAccountListItem;
  onOpenPayment: (invoice: ProFormaInvoiceData) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-gray-100 rounded-lg overflow-hidden bg-white shadow-sm">
      <button
        type="button"
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50/70 transition-colors text-left"
        onClick={() => setExpanded((v) => !v)}
      >
        {expanded ? (
          <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 text-gray-400 shrink-0" />
        )}

        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
          <User className="w-4 h-4 text-indigo-600" />
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-gray-900 truncate">
            {account.student.fullname}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {account.className}
            {account.sectionName ? ` / ${account.sectionName}` : ""}
            {account.batchName ? ` · ${account.batchName}` : ""}
            {" · "}
            <span className="font-mono">{account.admissionNo}</span>
          </p>
        </div>

        <div className="text-right shrink-0 ml-4">
          <span
            className={`text-sm font-semibold ${
              account.currentBalance > 0
                ? "text-red-600"
                : "text-emerald-600"
            }`}
          >
            {account.currentBalance > 0
              ? fmt(account.currentBalance) + " due"
              : "Cleared"}
          </span>
          <p className="text-[10px] text-gray-400 mt-0.5">
            {account.academicYear}
          </p>
        </div>
      </button>

      {expanded && (
        <StudentTimeline
          studentId={account.student._id}
          account={account}
          onOpenPayment={onOpenPayment}
        />
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function MonthlyInvoices() {
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [loadTriggered, setLoadTriggered] = useState(false);
  const [paymentInvoice, setPaymentInvoice] = useState<ProFormaInvoiceData | null>(null);
  const [paymentReceipt, setPaymentReceipt] = useState<ReceiptResult | null>(null);
  const [printingAll, setPrintingAll] = useState(false);

  const handleYearSelect = (option: YearOption | null) => {
    setSelectedClassId(option?.classId || "");
    setSelectedSectionId(option?.sectionId || "");
    setLoadTriggered(false);
  };

  const studentsQuery = useQuery({
    queryKey: ["billing-students", selectedClassId, selectedSectionId],
    queryFn: () =>
      accountingApi.listStudents({
        classId: selectedClassId,
        sectionId: selectedSectionId || undefined,
        limit: 200,
      }),
    enabled: loadTriggered && !!selectedClassId,
    staleTime: 60_000,
  });

  const accounts = studentsQuery.data?.accounts ?? [];

  const closePaymentModal = () => {
    setPaymentInvoice(null);
    setPaymentReceipt(null);
  };

  const handlePrintAll = async () => {
    if (!selectedClassId) return;
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    setPrintingAll(true);
    try {
      const result = await accountingApi.getClassProFormaInvoices(
        selectedClassId,
        month,
        selectedSectionId || undefined
      );
      if (!result?.invoices?.length) {
        toast.error("No invoices found for current month");
        return;
      }
      openProFormaWindow(result.invoices);
    } catch {
      toast.error("Failed to generate invoices");
    } finally {
      setPrintingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Monthly Billing
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Per-student fee timeline — view billing history, record payments, and
          print bills for any month.
        </p>
      </div>

      {/* Filter bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Year</Label>
            <YearSelect
              value={selectedSectionId || selectedClassId}
              onChange={handleYearSelect}
              size="sm"
              className="w-64"
              includeWholeClass
              placeholder="Select class & section"
            />
          </div>

          <Button
            onClick={() => setLoadTriggered(true)}
            disabled={!selectedClassId || studentsQuery.isFetching}
          >
            {studentsQuery.isFetching ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <User className="h-4 w-4 mr-2" />
            )}
            Load Students
          </Button>

          {accounts.length > 0 && (
            <Button
              variant="outline"
              onClick={handlePrintAll}
              disabled={printingAll}
              className="ml-auto"
            >
              {printingAll ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Printer className="h-4 w-4 mr-2" />
              )}
              Print All Bills (This Month)
            </Button>
          )}
        </div>
      </Card>

      {/* Student list */}
      {studentsQuery.isFetching && !studentsQuery.data && (
        <div className="flex items-center justify-center py-12 gap-2 text-gray-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Loading students...</span>
        </div>
      )}

      {studentsQuery.isError && (
        <Card className="p-6 flex items-center gap-3 text-red-600">
          <AlertCircle className="h-5 w-5" />
          <span className="text-sm">
            Failed to load students. Please try again.
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => studentsQuery.refetch()}
          >
            Retry
          </Button>
        </Card>
      )}

      {loadTriggered && !studentsQuery.isFetching && accounts.length === 0 && !studentsQuery.isError && (
        <Card className="p-8 text-center text-muted-foreground text-sm">
          No admitted students found for the selected class.
        </Card>
      )}

      {accounts.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm text-muted-foreground px-1">
            <span>
              {accounts.length} student{accounts.length !== 1 ? "s" : ""}
            </span>
            <span>
              {accounts.filter((a) => a.currentBalance > 0).length} with
              outstanding balance
            </span>
          </div>
          {accounts.map((account) => (
            <StudentAccordionRow
              key={account.admissionId}
              account={account}
              onOpenPayment={setPaymentInvoice}
            />
          ))}
        </div>
      )}

      {/* Payment modal */}
      <Dialog
        open={!!paymentInvoice}
        onOpenChange={(open) => {
          if (!open) closePaymentModal();
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {paymentReceipt ? "Payment Recorded" : "Record Payment"}
            </DialogTitle>
          </DialogHeader>
          {paymentInvoice && !paymentReceipt && (
            <TakePaymentModal
              invoice={paymentInvoice}
              onClose={closePaymentModal}
              onDone={(result) => setPaymentReceipt(result)}
            />
          )}
          {paymentReceipt && (
            <PaymentReceiptView
              result={paymentReceipt}
              onClose={closePaymentModal}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
