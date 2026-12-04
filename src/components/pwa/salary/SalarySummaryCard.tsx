"use client";

import { memo } from "react";
import { cn } from "@/lib/utils";
import type { MyPayroll } from "@/service/payroll/types";
import { formatRs } from "../format";

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-[10px] text-white/60 dark:text-black/50">{label}</p>
      <p className="text-sm font-semibold text-white dark:text-black">{formatRs(value)}</p>
    </div>
  );
}

export const SalarySummaryCard = memo(function SalarySummaryCard({ payroll }: { payroll: MyPayroll }) {
  const monthly = payroll.profile?.monthlySalary ?? 0;
  const hasDue = payroll.salaryPayable > 0;

  return (
    <div className="bg-black dark:bg-white rounded-2xl p-4 space-y-4">
      <div>
        <p className="text-xs text-white/70 dark:text-black/60">Salary payable to you</p>
        <p className={cn("text-3xl font-bold", hasDue ? "text-emerald-400 dark:text-emerald-600" : "text-white dark:text-black")}>
          {formatRs(payroll.salaryPayable)}
        </p>
      </div>
      <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/15 dark:border-black/10">
        <Stat label="Monthly salary" value={monthly} />
        <Stat label="Advance due" value={payroll.advanceOutstanding} />
        <Stat label="Loan due" value={payroll.loanOutstanding} />
      </div>
    </div>
  );
});
