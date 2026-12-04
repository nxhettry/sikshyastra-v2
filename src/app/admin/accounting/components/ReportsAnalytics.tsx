"use client";

import { useCallback, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Download, Loader2, TrendingUp, Users, Wallet, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  accountingApi,
  type StudentsListSummary,
  type StudentsListGroup,
} from "@/service/accounting/api";
import { formatBs, currentBsYear } from "../lib/bs-format";
import { formatClassLabel } from "@/lib/class-label";
import { useAcademicYearContext } from "@/hooks/useAcademicYearContext";
import { useFiscalYears } from "@/hooks/useFiscalYears";

function fmt(n: number) {
  return `Rs ${Math.round(n).toLocaleString("en-IN")}`;
}

function downloadCsv(rows: string[][], filename: string) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string; sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-start gap-3">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${color}`}>
        <Icon className="w-4.5 h-4.5" />
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-lg font-bold text-gray-900 leading-tight">{value}</p>
        {sub && <p className="text-[11px] text-gray-400">{sub}</p>}
      </div>
    </div>
  );
}

// ── Tab ───────────────────────────────────────────────────────────────────────

function Tab({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${active ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"
        }`}
    >
      {label}
    </button>
  );
}

// ── Overview tab ──────────────────────────────────────────────────────────────

function OverviewTab({ summary }: { summary: StudentsListSummary }) {
  const total = summary.totalStudents;
  const totalCharged = summary.totalCharges;
  const totalPaid = summary.totalPaid;
  const totalDue = summary.totalDue;
  const cleared = summary.cleared;
  const rate = summary.collectionRate;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Students" value={String(total)} sub={`${currentBsYear()} admissions`} icon={Users} color="bg-blue-50 text-blue-600" />
        <StatCard label="Total Collection" value={fmt(totalPaid)} sub={`Out of ${fmt(totalCharged)}`} icon={Wallet} color="bg-emerald-50 text-emerald-600" />
        <StatCard label="Outstanding Fees" value={fmt(totalDue)} sub={`${total - cleared} students due`} icon={TrendingUp} color="bg-amber-50 text-amber-600" />
        <StatCard label="Collection Rate" value={`${rate}%`} sub={`${cleared} / ${total} cleared`} icon={CheckCircle} color="bg-violet-50 text-violet-600" />
      </div>

      {/* Progress bar */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <div className="flex justify-between text-xs text-gray-500 mb-2">
          <span>Collection Progress</span>
          <span>{fmt(totalPaid)} / {fmt(totalCharged)}</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-3">
          <div
            className="bg-emerald-500 h-3 rounded-full transition-all"
            style={{ width: `${totalCharged > 0 ? Math.min(100, (totalPaid / totalCharged) * 100) : 0}%` }}
          />
        </div>
      </div>
    </div>
  );
}

// ── Class-wise tab ──────────────────────────────────────────────────────────

function ClassWiseTab({ byClass }: { byClass: StudentsListGroup[] }) {
  const rows = byClass.map((g) => {
    const classLabel = formatClassLabel(g.className, g.sectionName);
    const batchLabel = g.batchName || "No Batch";
    return {
      cls: `${batchLabel} · ${classLabel}`,
      count: g.students,
      charged: g.charged,
      paid: g.paid,
      due: g.due,
    };
  });

  const handleExport = () => {
    const headers = ["Group", "Students", "Total Charges", "Paid", "Due"];
    const data = rows.map((r) => [r.cls, String(r.count), String(r.charged), String(r.paid), String(r.due)]);
    downloadCsv([headers, ...data], "class-wise-report.csv");
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5 h-8 text-xs">
          <Download className="w-3.5 h-3.5" /> Export CSV
        </Button>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Class</th>
              <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500">Students</th>
              <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500">Total Charges</th>
              <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500">Paid</th>
              <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500">Due</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.cls} className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors">
                <td className="px-4 py-2.5 font-medium text-gray-800">{r.cls}</td>
                <td className="px-4 py-2.5 text-right text-gray-600">{r.count}</td>
                <td className="px-4 py-2.5 text-right text-gray-600 font-mono">{fmt(r.charged)}</td>
                <td className="px-4 py-2.5 text-right text-emerald-700 font-mono font-medium">{fmt(r.paid)}</td>
                <td className="px-4 py-2.5 text-right font-mono">
                  {r.due > 0 ? (
                    <span className="text-red-600 font-medium">{fmt(r.due)}</span>
                  ) : (
                    <span className="text-emerald-600">Cleared</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Students dues tab ──────────────────────────────────────────────────────────

const DUES_PAGE_SIZE = 50;

function StudentsDuesTab({ totalDueStudents }: { totalDueStudents: number }) {
  const [sortBy, setSortBy] = useState<"due" | "name">("due");
  const [page, setPage] = useState(1);

  // Refetches whenever page changes — only loads the slice the user is viewing.
  const { data, isLoading } = useQuery({
    queryKey: ["accounting", "students", "due", page],
    queryFn: () =>
      accountingApi.listStudents({
        dueOnly: true,
        limit: DUES_PAGE_SIZE,
        page,
      }),
    staleTime: 60_000,
  });

  const accounts = data?.accounts ?? [];
  const totalPages = data?.pagination.totalPages ?? 1;
  const total = data?.pagination.total ?? totalDueStudents;

  // Sorting happens client-side on the current page only. Backend already sorts by
  // admission date; here we let the admin re-sort the visible page.
  const withDue = [...accounts].sort((a, b) =>
    sortBy === "due"
      ? b.currentBalance - a.currentBalance
      : a.student.fullname.localeCompare(b.student.fullname)
  );

  const handleExport = async () => {
    // Pull every due row in one shot for the CSV — bounded by `total` which is
    // already known to be small in most schools (else operator can refine filters).
    const full = await accountingApi.listStudents({
      dueOnly: true,
      limit: Math.min(200, Math.max(total, DUES_PAGE_SIZE)),
      page: 1,
    });
    const headers = ["Name", "Admission No.", "Class", "Admission Date (BS)", "Due"];
    const rows = (full.accounts ?? []).map((a) => [
      a.student.fullname,
      a.admissionNo,
      `${a.batchName ? `${a.batchName} · ` : ""}${formatClassLabel(a.className, a.sectionName)}`,
      formatBs(a.admissionDate),
      String(a.currentBalance),
    ]);
    downloadCsv([headers, ...rows], "pending-dues.csv");
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{total} students with pending dues</p>
        <div className="flex gap-2">
          <div className="flex rounded-lg border border-gray-200 overflow-hidden text-xs">
            <button
              onClick={() => setSortBy("due")}
              className={`px-3 py-1.5 font-medium ${sortBy === "due" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-50"}`}
            >
              By Amount
            </button>
            <button
              onClick={() => setSortBy("name")}
              className={`px-3 py-1.5 font-medium ${sortBy === "name" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-50"}`}
            >
              By Name
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5 h-8 text-xs">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </Button>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Student</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Class</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Admission Date</th>
              <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500">Paid</th>
              <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500">Due</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-gray-400 text-sm">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-400 mx-auto" />
                </td>
              </tr>
            ) : withDue.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-gray-400 text-sm">
                  <CheckCircle className="w-6 h-6 text-emerald-400 mx-auto mb-1" />
                  All students have cleared their fees!
                </td>
              </tr>
            ) : (
              withDue.map((a) => (
                <tr key={a.admissionId} className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-gray-900">{a.student.fullname}</p>
                    <p className="text-[11px] text-gray-400 font-mono">{a.admissionNo}</p>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-600">
                    <p>{formatClassLabel(a.className, a.sectionName)}</p>
                    {a.batchName ? <p className="text-[10px] text-gray-400 mt-0.5">{a.batchName}</p> : null}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">{formatBs(a.admissionDate)}</td>
                  <td className="px-4 py-2.5 text-right text-xs text-emerald-700 font-mono">{fmt(a.totalPaid)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <span className="text-red-600 font-bold font-mono text-sm">{fmt(a.currentBalance)}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7 text-xs"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-7 text-xs"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

type ReportsSubtab = "overview" | "class" | "students";

const VALID_SUBTABS: ReportsSubtab[] = ["overview", "class", "students"];

function normalizeSubtab(raw: string | null): ReportsSubtab {
  if (raw && (VALID_SUBTABS as string[]).includes(raw)) return raw as ReportsSubtab;
  return "overview";
}

export function ReportsAnalytics() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = normalizeSubtab(searchParams.get("subtab"));

  const setTab = useCallback(
    (next: ReportsSubtab) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next === "overview") {
        params.delete("subtab");
      } else {
        params.set("subtab", next);
      }
      const qs = params.toString();
      router.push(qs ? `?${qs}` : "?");
    },
    [router, searchParams]
  );

  // Summary-only request: limit=1 ships a single-row payload while the backend still
  // computes the full-set aggregates (summary + byClass). Class-wise and Pending
  // Dues stay on these lifetime, all-time totals — only the Overview stat cards
  // below are scoped to the topbar's selected year.
  const { data, isLoading } = useQuery({
    queryKey: ["accounting", "students", "summary"],
    queryFn: () => accountingApi.listStudents({ limit: 1 }),
    staleTime: 60_000,
  });

  const byClass = data?.byClass ?? [];
  const lifetimeSummary = data?.summary;

  // Overview's stat cards read from this instead — listStudents' summary is
  // each admission's lifetime running total, which can't answer "this
  // year's collection." Falls back to the same lifetime summary if the
  // selected academic year has no matching FiscalYear row yet (data gap),
  // rather than showing a stuck loader. Class-wise and Pending Dues keep
  // reading lifetimeSummary/data above unchanged — their row-level data
  // (byClass, the dues list) is still all-time, so a FY-scoped count here
  // would disagree with the rows it's supposedly counting.
  const { selectedYear: globalSelectedYear } = useAcademicYearContext();
  const { data: fiscalYears } = useFiscalYears();
  const resolvedFiscalYearId = fiscalYears?.find(
    (fy) => fy.title === globalSelectedYear?.title
  )?.id;

  const { data: feeSummary, isLoading: isFeeSummaryLoading } = useQuery({
    queryKey: ["accounting", "reports", "fee-collection-summary", resolvedFiscalYearId ?? null],
    queryFn: () => accountingApi.getFeeCollectionSummary({ fiscalYearId: resolvedFiscalYearId }),
    staleTime: 60_000,
  });

  const overviewSummary = feeSummary ?? lifetimeSummary;

  return (
    <div className="space-y-4 max-w-5xl">
      {/* Tabs */}
      <div className="border-b border-gray-200 flex gap-1 overflow-x-auto">
        <Tab label="Overview" active={tab === "overview"} onClick={() => setTab("overview")} />
        <Tab label="Class-wise" active={tab === "class"} onClick={() => setTab("class")} />
        <Tab label="Pending Dues" active={tab === "students"} onClick={() => setTab("students")} />
      </div>

      {isLoading || !lifetimeSummary ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
        </div>
      ) : (
        <>
          {tab === "overview" &&
            (isFeeSummaryLoading || !overviewSummary ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
              </div>
            ) : (
              <OverviewTab summary={overviewSummary} />
            ))}
          {tab === "class" && <ClassWiseTab byClass={byClass} />}
          {tab === "students" && (
            <StudentsDuesTab
              totalDueStudents={lifetimeSummary.totalStudents - lifetimeSummary.cleared}
            />
          )}
        </>
      )}
    </div>
  );
}