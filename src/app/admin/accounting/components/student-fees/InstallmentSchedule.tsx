"use client";

import { memo, useCallback, useState } from "react";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useStudentInstallments } from "@/hooks/useStudentFeeLedger";
import type { Installment, InstallmentStatus } from "@/service/accounting/api";
import { formatBs } from "../../lib/bs-format";
import { formatRs } from "../scholarship-constants";

const STATUS_STYLE: Record<InstallmentStatus, { label: string; className: string }> = {
  UPCOMING: { label: "Upcoming", className: "bg-gray-100 text-gray-600" },
  DUE: { label: "Due", className: "bg-blue-100 text-blue-700" },
  OVERDUE: { label: "Overdue", className: "bg-red-100 text-red-700" },
  PARTIAL: { label: "Part paid", className: "bg-amber-100 text-amber-700" },
  PAID: { label: "Paid", className: "bg-emerald-100 text-emerald-700" },
  WAIVED: { label: "Waived", className: "bg-violet-100 text-violet-700" },
};

const InstallmentRow = memo(function InstallmentRow({
  installment,
  expanded,
  onToggle,
}: {
  installment: Installment;
  expanded: boolean;
  onToggle: (id: string) => void;
}) {
  const status = STATUS_STYLE[installment.status];
  const { charges, discounts } = installment.lines;
  return (
    <>
      <tr
        className="border-b border-gray-50 hover:bg-gray-50/40 cursor-pointer"
        onClick={() => onToggle(installment.id)}
      >
        <td className="px-4 py-2.5 text-xs text-gray-700">
          <span className="flex items-center gap-1">
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {installment.label}
          </span>
        </td>
        <td className="px-4 py-2.5 text-xs text-gray-500">{formatBs(installment.dueDate)}</td>
        <td className="px-4 py-2.5 text-right text-xs font-mono">{formatRs(installment.netAmount)}</td>
        <td className="px-4 py-2.5 text-right text-xs font-mono text-red-600">
          {installment.dueAmount > 0 ? formatRs(installment.dueAmount) : "—"}
        </td>
        <td className="px-4 py-2.5 text-right">
          <Badge className={`text-[10px] ${status.className}`}>{status.label}</Badge>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-gray-50/60 border-b border-gray-100">
          <td colSpan={5} className="px-8 py-2 text-[11px] text-gray-600 space-y-0.5">
            {charges.map((l, i) => (
              <div key={`c${i}`} className="flex justify-between">
                <span>{l.label}</span>
                <span className="font-mono">{formatRs(l.amount)}</span>
              </div>
            ))}
            {discounts.map((l, i) => (
              <div key={`d${i}`} className="flex justify-between text-emerald-700">
                <span>(−) {l.label}</span>
                <span className="font-mono">−{formatRs(l.amount)}</span>
              </div>
            ))}
            {installment.paidAmount > 0 && (
              <div className="flex justify-between text-blue-700">
                <span>Paid</span>
                <span className="font-mono">{formatRs(installment.paidAmount)}</span>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
});

/** The student's fee schedule for the session: every bill, when it is due and what is left. */
export const InstallmentSchedule = memo(function InstallmentSchedule({ studentId }: { studentId: string }) {
  const { data, isLoading, isError } = useStudentInstallments(studentId);
  const [expanded, setExpanded] = useState<string | null>(null);
  const toggle = useCallback((id: string) => setExpanded((cur) => (cur === id ? null : id)), []);

  if (isLoading)
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
      </div>
    );
  if (isError) return <p className="text-center text-sm text-red-500 py-8">Failed to load the schedule</p>;
  if (!data?.admission || data.installments.length === 0)
    return <p className="text-center text-gray-400 text-sm py-8">No fee schedule yet</p>;

  const totals = data.totals;
  return (
    <div>
      {totals && (
        <div className="grid grid-cols-4 gap-2 p-3 text-center text-xs border-b border-gray-100">
          <div>
            <p className="text-gray-400">Session total</p>
            <p className="font-semibold text-gray-800">{formatRs(totals.scheduled)}</p>
          </div>
          <div>
            <p className="text-gray-400">Paid</p>
            <p className="font-semibold text-emerald-700">{formatRs(totals.paid)}</p>
          </div>
          <div>
            <p className="text-gray-400">Overdue</p>
            <p className="font-semibold text-red-600">{formatRs(totals.overdue)}</p>
          </div>
          <div>
            <p className="text-gray-400">Upcoming</p>
            <p className="font-semibold text-gray-700">{formatRs(totals.upcoming)}</p>
          </div>
        </div>
      )}
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Bill</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Pay by</th>
            <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Amount</th>
            <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Due</th>
            <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Status</th>
          </tr>
        </thead>
        <tbody>
          {data.installments.map((i) => (
            <InstallmentRow key={i.id} installment={i} expanded={expanded === i.id} onToggle={toggle} />
          ))}
        </tbody>
      </table>
    </div>
  );
});
