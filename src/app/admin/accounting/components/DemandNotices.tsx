"use client";

import { useState } from "react";
import {
  Receipt,
  Loader2,
  Printer,
  User,
  AlertCircle,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  accountingApi,
  type StudentAccountListItem,
  type StudentAccountDetails,
  type ProFormaInvoiceData,
} from "@/service/accounting/api";
import { YearSelect } from "@/components/YearSelect";
import type { YearOption } from "@/hooks/useYearOptions";
import { bsSuffix } from "@/lib/bs-format";
import { PrintPreviewDialog } from "@/components/printing/PrintPreviewDialog";
import { mapDemandToFeeBillData } from "@/lib/printing";
import { getFullSchoolName, renderSchoolIdentityHtml } from "@/lib/school-name";
import { formatClassLabel } from "@/lib/class-label";
import { printWindowWhenReady } from "@/lib/print-when-ready";
import type { FeeBillData, SchoolBrand } from "@/lib/printing/types";

// ── Types ──────────────────────────────────────────────────────────────────────

interface UnpaidMonth {
  month: string;
  monthLabel: string;
  charges: number;
  discounts: number;
  paid: number;
  balance: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const fmt = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

function currentYearMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function todayFormatted(): string {
  const now = new Date();
  return `${now.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })}${bsSuffix(now)}`;
}

function toSchoolBrand(school: ProFormaInvoiceData["school"]): SchoolBrand {
  return {
    schoolName: school.schoolName,
    schoolNamePrefix: school.schoolNamePrefix,
    address: school.address,
    phone: school.phone,
    email: school.email,
    pan: school.pan,
    registrationNo: school.registrationNo,
    logoUrl: school.logoUrl,
  };
}

// Builds the printable FeeBillData for one student's demand notice, netting
// out advanceCredit so the printed closing balance matches the on-screen
// `currentBalance` exactly — see mapDemandToFeeBillData's contract.
function buildDemandFeeBillData(
  proforma: ProFormaInvoiceData,
  account: StudentAccountListItem,
  details: StudentAccountDetails,
  unpaidMonths: UnpaidMonth[]
): FeeBillData {
  return mapDemandToFeeBillData({
    school: toSchoolBrand(proforma.school),
    student: {
      fullname: proforma.student.fullname,
      admissionNumber: proforma.student.admissionNo,
      rollNumber: proforma.student.rollNumber,
      classLabel: proforma.student.className,
      sectionLabel: proforma.student.sectionName,
      batchLabel: account.batchName,
      academicYear: account.academicYear,
    },
    buckets: unpaidMonths.map((m) => ({
      label: m.monthLabel,
      period: m.month,
      charges: m.charges,
      discounts: m.discounts,
      paid: m.paid,
      due: m.balance,
    })),
    advanceCredit: details.balance?.advanceCredit ?? 0,
    issuedAt: todayFormatted(),
    referenceNo: proforma.student.admissionNo,
  });
}

// Reads the server-derived period buckets — the single source of truth — so
// the printed bill matches the Student Ledger, Monthly Invoices and Collect
// Payment screens exactly. Returns one row per bucket with an outstanding due.
function getUnpaidMonths(details: StudentAccountDetails): UnpaidMonth[] {
  const buckets = details.balance?.buckets ?? [];
  return buckets
    .filter((b) => b.due > 0)
    .map((b) => ({
      month: b.period,
      monthLabel: b.label,
      charges: b.charges,
      discounts: b.discounts,
      paid: b.paid,
      balance: b.due,
    }));
}

// ── Print utilities ───────────────────────────────────────────────────────────

const esc = (v: string | undefined) => {
  if (!v) return "";
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

const NOTICE_CSS = `
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, sans-serif; font-size: 13px; color: #111; margin: 0; }
  .page { padding: 0; }
  .page-break { page-break-after: always; height: 0; }
  .header { border-bottom: 2px solid #222; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-start; }
  .header h1 { font-size: 20px; margin: 0 0 3px; font-weight: 700; }
  .invoice-label { text-align: right; }
  .invoice-label .title { font-size: 16px; font-weight: 700; color: #1e3a5f; letter-spacing: 0.5px; }
  .invoice-label .ref { font-size: 11px; color: #666; margin-top: 4px; }
  .invoice-label .date { font-size: 11px; color: #666; }
  .muted { color: #555; font-size: 11px; margin: 2px 0; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
  .box { border: 1px solid #ddd; padding: 10px; border-radius: 4px; background: #fafafa; }
  .box-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #888; margin-bottom: 4px; }
  .box-val { font-weight: 600; font-size: 14px; }
  .box-sub { font-size: 11px; color: #555; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
  th, td { padding: 7px 9px; border: 1px solid #ddd; }
  th { background: #f0f0f0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.3px; }
  .right { text-align: right; }
  .red { color: #b91c1c; }
  .green { color: #15803d; }
  .bold { font-weight: 700; }
  .total-row td { background: #f8f8f8; font-size: 14px; border-top: 2px solid #333; }
  .settle-note { font-size: 11px; color: #555; margin-top: 10px; margin-bottom: 10px; }
  .footer { font-size: 11px; color: #999; margin-top: 14px; border-top: 1px solid #ddd; padding-top: 8px; display: flex; justify-content: space-between; }
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .page-break { page-break-after: always; } }
`;

function buildNoticePage(
  school: ProFormaInvoiceData["school"],
  student: ProFormaInvoiceData["student"],
  account: StudentAccountListItem,
  unpaidMonths: UnpaidMonth[],
  advanceCredit: number
): string {
  const rawDue = unpaidMonths.reduce((s, m) => s + m.balance, 0);
  // Net out any unallocated advance payment so this matches the account's
  // on-screen currentBalance (== rawDue - advanceCredit), never rawDue alone.
  const totalDue = Math.max(0, rawDue - advanceCredit);
  const today = todayFormatted();

  const monthRows = unpaidMonths
    .map(
      (m) => `
<tr>
  <td>${esc(m.monthLabel)}</td>
  <td class="right">NPR ${m.charges.toLocaleString()}</td>
  <td class="right ${m.discounts > 0 ? "green" : ""}">${m.discounts > 0 ? `(NPR ${m.discounts.toLocaleString()})` : "—"}</td>
  <td class="right ${m.paid > 0 ? "green" : ""}">${m.paid > 0 ? `NPR ${m.paid.toLocaleString()}` : "—"}</td>
  <td class="right red bold">NPR ${m.balance.toLocaleString()}</td>
</tr>`
    )
    .join("");

  return `
<div class="page">
  <div class="header">
    <div>
      ${renderSchoolIdentityHtml(school, esc)}
      <p class="muted">${esc(school.address)}${school.phone ? ` | ${esc(school.phone)}` : ""}${school.email ? ` | ${esc(school.email)}` : ""}</p>
      ${school.pan ? `<p class="muted">PAN: ${esc(school.pan)}${school.registrationNo ? ` | Reg: ${esc(school.registrationNo)}` : ""}</p>` : ""}
    </div>
    <div class="invoice-label">
      <div class="title">FEE STATEMENT</div>
      <div class="ref">Adm. No: ${esc(student.admissionNo)}</div>
      <div class="date">Date: ${esc(today)}</div>
    </div>
  </div>

  <div class="grid">
    <div class="box">
      <div class="box-label">Student</div>
      <div class="box-val">${esc(student.fullname)}</div>
      <div class="box-sub">Class: ${esc(formatClassLabel(student.className, student.sectionName))}${student.rollNumber ? ` | Roll: ${esc(student.rollNumber)}` : ""}</div>
      <div class="box-sub">Adm. No: ${esc(student.admissionNo)}</div>
    </div>
    <div class="box">
      <div class="box-label">Guardian</div>
      <div class="box-val">${esc(student.guardianName) || "—"}</div>
      ${student.guardianPhone ? `<div class="box-sub">Phone: ${esc(student.guardianPhone)}</div>` : ""}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Particulars</th>
        <th class="right">Charged</th>
        <th class="right">Discount</th>
        <th class="right">Paid</th>
        <th class="right">Balance Due</th>
      </tr>
    </thead>
    <tbody>${monthRows}</tbody>
    <tfoot>
      ${advanceCredit > 0
        ? `<tr><td colspan="4" class="right">Advance / Credit Applied</td><td class="right green">(NPR ${advanceCredit.toLocaleString()})</td></tr>`
        : ""}
      <tr class="total-row">
        <td colspan="4" class="bold">Total Outstanding</td>
        <td class="right red bold">NPR ${totalDue.toLocaleString()}</td>
      </tr>
    </tfoot>
  </table>

  <p class="settle-note">Please visit the school accounts office to settle the outstanding dues.</p>

  <div class="footer">
    <span>${esc(getFullSchoolName(school))} — Accounts Office</span>
    <span>${school.phone ? `Tel: ${esc(school.phone)}` : ""}</span>
  </div>
</div>`;
}

function openNoticeWindow(pages: string[]) {
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) {
    toast.error("Popup blocked — please allow popups to print");
    return;
  }
  const body = pages.join('<div class="page-break"></div>');
  win.document.open();
  win.document.write(
    `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Fee Statement</title><style>${NOTICE_CSS}</style></head><body>${body}</body></html>`
  );
  win.document.close();
  void printWindowWhenReady(win);
}

// ── StudentDueRow ─────────────────────────────────────────────────────────────

function StudentDueRow({ account }: { account: StudentAccountListItem }) {
  const [loading, setLoading] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [feeBillData, setFeeBillData] = useState<FeeBillData | null>(null);

  const handlePrint = async () => {
    setLoading(true);
    try {
      const month = currentYearMonth();
      const [details, proforma] = await Promise.all([
        accountingApi.getStudentAccount(account.student._id),
        accountingApi.getStudentProFormaInvoice(account.student._id, month),
      ]);
      const unpaidMonths = getUnpaidMonths(details);
      if (unpaidMonths.length === 0) {
        toast.info("No outstanding months found for this student");
        return;
      }
      setFeeBillData(buildDemandFeeBillData(proforma, account, details, unpaidMonths));
      setPrintOpen(true);
    } catch {
      toast.error("Failed to generate fee statement");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <tr className="hover:bg-white/80 transition-colors">
      <td className="px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
            <User className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">
              {account.student.fullname}
            </p>
            <p className="text-[11px] text-gray-400 font-mono">
              {account.admissionNo}
            </p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {account.className}
        {account.sectionName ? ` / ${account.sectionName}` : ""}
      </td>
      <td className="px-4 py-3 text-right">
        <span className="text-sm font-semibold text-red-600">
          {fmt(account.currentBalance)}
        </span>
      </td>
      <td className="px-4 py-3 text-right">
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs gap-1.5 px-2.5"
          disabled={loading}
          onClick={handlePrint}
        >
          {loading ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Printer className="h-3 w-3" />
          )}
          Print Bill
        </Button>
      </td>
    </tr>
    {feeBillData && (
      <PrintPreviewDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        kind="feeBill"
        data={feeBillData}
      />
    )}
    </>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function DemandNotices() {
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [loadTriggered, setLoadTriggered] = useState(false);
  const [printingAll, setPrintingAll] = useState(false);

  const handleYearSelect = (option: YearOption | null) => {
    setSelectedClassId(option?.classId || "");
    setSelectedSectionId(option?.sectionId || "");
    setLoadTriggered(false);
  };

  const studentsQuery = useQuery({
    queryKey: ["demand-notice-students", selectedClassId, selectedSectionId],
    queryFn: () =>
      accountingApi.listStudents({
        classId: selectedClassId,
        sectionId: selectedSectionId || undefined,
        dueOnly: true,
        limit: 200,
      }),
    enabled: loadTriggered && !!selectedClassId,
    staleTime: 60_000,
  });

  const accounts = studentsQuery.data?.accounts ?? [];
  const totalOutstanding = accounts.reduce((s, a) => s + a.currentBalance, 0);

  const handlePrintAll = async () => {
    if (accounts.length === 0) return;
    setPrintingAll(true);
    try {
      const month = currentYearMonth();
      const results = await Promise.all(
        accounts.map((a) =>
          Promise.all([
            accountingApi.getStudentAccount(a.student._id),
            accountingApi.getStudentProFormaInvoice(a.student._id, month),
          ])
        )
      );

      const pages: string[] = [];
      for (let i = 0; i < accounts.length; i++) {
        const [details, proforma] = results[i];
        const unpaidMonths = getUnpaidMonths(details);
        if (unpaidMonths.length === 0) continue;
        pages.push(
          buildNoticePage(
            proforma.school,
            proforma.student,
            accounts[i],
            unpaidMonths,
            details.balance?.advanceCredit ?? 0
          )
        );
      }

      if (pages.length === 0) {
        toast.info("No students with outstanding billed months found");
        return;
      }

      openNoticeWindow(pages);
      toast.success(`Printed ${pages.length} fee statement${pages.length !== 1 ? "s" : ""}`);
    } catch {
      toast.error("Failed to generate fee statements");
    } finally {
      setPrintingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Receipt className="h-5 w-5 text-indigo-500" />
          Outstanding Fee Statements
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Print fee statements for students with outstanding dues to send home with the guardian.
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
              className="ml-auto gap-2 border-red-200 text-red-700 hover:bg-red-50"
            >
              {printingAll ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Printer className="h-4 w-4" />
              )}
              Print All Bills ({accounts.length})
            </Button>
          )}
        </div>
      </Card>

      {/* Loading state */}
      {studentsQuery.isFetching && !studentsQuery.data && (
        <div className="flex items-center justify-center py-12 gap-2 text-gray-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Loading students with outstanding dues...</span>
        </div>
      )}

      {/* Error state */}
      {studentsQuery.isError && (
        <Card className="p-6 flex items-center gap-3 text-red-600">
          <AlertCircle className="h-5 w-5" />
          <span className="text-sm">Failed to load students. Please try again.</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => studentsQuery.refetch()}
          >
            Retry
          </Button>
        </Card>
      )}

      {/* Empty state — all clear */}
      {loadTriggered &&
        !studentsQuery.isFetching &&
        accounts.length === 0 &&
        !studentsQuery.isError && (
          <Card className="p-8 text-center">
            <div className="text-emerald-600 font-semibold text-sm">
              All fees are settled for this class!
            </div>
            <p className="text-muted-foreground text-xs mt-1">
              No students with outstanding dues found.
            </p>
          </Card>
        )}

      {/* Student table */}
      {accounts.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {accounts.length} student{accounts.length !== 1 ? "s" : ""} with outstanding dues
            </span>
            <span className="text-xs text-red-600 font-semibold">
              Total outstanding: {fmt(totalOutstanding)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50/60 border-b border-gray-100">
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                    Student
                  </th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                    Class
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                    Outstanding
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {accounts.map((account) => (
                  <StudentDueRow key={account.admissionId} account={account} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
