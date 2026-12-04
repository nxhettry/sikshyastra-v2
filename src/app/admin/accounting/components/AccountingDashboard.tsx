"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Users, TrendingUp, AlertCircle, CheckCircle,
  ArrowRight, Receipt, UserPlus, Wallet,
} from "lucide-react";
import { accountingApi } from "@/service/accounting/api";
import { formatClassLabel } from "@/lib/class-label";
import { formatBs, currentBsYear } from "../lib/bs-format";
import { getBsToday } from "@/lib/calendar-date";

function fmt(n: number) {
  return `Rs. ${new Intl.NumberFormat("en-IN").format(Math.round(n))}`;
}

function KpiCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string; sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  color: "blue" | "emerald" | "amber" | "violet";
}) {
  const light: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600", emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700", violet: "bg-violet-50 text-violet-700",
  };
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-start gap-3">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${light[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 font-medium truncate">{label}</p>
        <p className="text-xl font-bold text-gray-900 leading-tight mt-0.5 truncate">{value}</p>
        {sub && <p className="text-[11px] text-gray-400 mt-0.5 truncate">{sub}</p>}
      </div>
    </div>
  );
}

function QuickAction({ label, icon: Icon, color, onClick }: {
  label: string; icon: React.ComponentType<{ className?: string }>; color: string; onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-2 p-4 rounded-xl border bg-white shadow-sm hover:shadow-md transition-all group ${color}`}
    >
      <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-current/10 group-hover:scale-110 transition-transform">
        <Icon className="w-5 h-5" />
      </div>
      <span className="text-xs font-medium text-gray-700">{label}</span>
    </button>
  );
}

export function AccountingDashboard({ onNavigate }: { onNavigate?: (view: string) => void }) {
  // Dashboard only needs the summary + a tiny window for the "Recent Admissions" panel,
  // so we ask for limit=8 instead of pulling every active admission.
  const { data, isLoading } = useQuery({
    queryKey: ["accounting", "students", "dashboard"],
    queryFn: () => accountingApi.listStudents({ limit: 20 }),
    staleTime: 60_000,
  });

  const accounts = data?.accounts ?? [];
  const totalStudents = data?.summary?.totalStudents ?? 0;
  const totalPaid = data?.summary?.totalPaid ?? 0;
  const totalDues = data?.summary?.totalDue ?? 0;
  const clearedCount = data?.summary?.cleared ?? 0;
  const collectionRate = data?.summary?.collectionRate ?? 0;

  const currentBsMonth = getBsToday().month;
  const bsYear = currentBsYear();
  const BS_MONTHS_EN = ["Baishakh", "Jestha", "Ashad", "Shrawan", "Bhadra", "Ashwin", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"];

  const recent = [...accounts]
    .filter((a) => a.totalPaid > 0)
    .sort((a, b) => new Date(b.admissionDate).getTime() - new Date(a.admissionDate).getTime())
    .slice(0, 8);

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Total Students" value={isLoading ? "…" : String(totalStudents)} sub={`Enrolled in ${bsYear} BS`} icon={Users} color="blue" />
        <KpiCard label="Total Collected" value={isLoading ? "…" : fmt(totalPaid)} sub={`${BS_MONTHS_EN[currentBsMonth]} ${bsYear}`} icon={Wallet} color="emerald" />
        <KpiCard label="Pending Dues" value={isLoading ? "…" : fmt(totalDues)} sub={`${totalStudents - clearedCount} students pending`} icon={AlertCircle} color="amber" />
        <KpiCard label="Collection Rate" value={isLoading ? "…" : `${collectionRate}%`} sub={`${clearedCount} / ${totalStudents} cleared`} icon={TrendingUp} color="violet" />
      </div>

      <div>
        <p className="text-xs text-gray-500 font-medium mb-2">Quick Actions</p>
        <div className="grid grid-cols-3 gap-3">
          <QuickAction label="New Admission" icon={UserPlus} color="text-indigo-600 border-indigo-100 hover:border-indigo-300" onClick={() => onNavigate?.("admission")} />
          <QuickAction label="Collect Payment" icon={Receipt} color="text-emerald-600 border-emerald-100 hover:border-emerald-300" onClick={() => onNavigate?.("payments")} />
          <QuickAction label="Student Ledger" icon={CheckCircle} color="text-blue-600 border-blue-100 hover:border-blue-300" onClick={() => onNavigate?.("students")} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <p className="text-sm font-semibold text-gray-800">Recent Admissions</p>
          <button onClick={() => onNavigate?.("students")} className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium">
            View all <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-gray-400 text-sm">Loading…</div>
        ) : recent.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-gray-400 gap-1">
            <Receipt className="w-6 h-6 opacity-30 mb-1" />
            <p className="text-sm">No records found</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-4 py-2 text-xs font-medium text-gray-500">Student</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">Class</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">Admission Date</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500 text-right">Paid</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500 text-right">Balance</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((acc) => (
                <tr key={acc.admissionId} className="border-t border-gray-50 hover:bg-gray-50/60 transition-colors">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-gray-900 text-sm">{acc.student.fullname}</p>
                    <p className="text-[11px] text-gray-400 font-mono">{acc.admissionNo}</p>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-600">
                    <p>{formatClassLabel(acc.className, acc.sectionName)}</p>
                    {acc.batchName ? <p className="text-[10px] text-gray-400 mt-0.5">{acc.batchName}</p> : null}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-600">{formatBs(acc.admissionDate)}</td>
                  <td className="px-4 py-2.5 text-xs text-right text-emerald-700 font-medium">{fmt(acc.totalPaid)}</td>
                  <td className="px-4 py-2.5 text-right">
                    {acc.currentBalance > 0 ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-red-50 text-red-700 border border-red-100">{fmt(acc.currentBalance)}</span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">Cleared</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}