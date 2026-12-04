"use client";

import { memo } from "react";
import { ArrowDownLeft, ArrowUpRight, Banknote } from "lucide-react";
import { cn } from "@/lib/utils";
import { BS_MONTHS_EN } from "@/lib/calendar-date";
import type { PayrollPeriod } from "@/service/payroll/types";
import type { PartyLedgerEntry } from "@/service/general-ledger/types";
import { formatEntryDate, formatRs } from "../format";

const cardClass =
  "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3 flex items-start gap-3";

// Staff party balances are debit-positive: a credit balance is salary the
// school still owes; a debit balance is advance/loan the staff member owes.
export const describeStaffBalance = (balance: number) => {
  if (Math.abs(balance) < 0.005) return { label: "Settled", amount: 0, owedToYou: false };
  return balance < 0
    ? { label: "Due to you", amount: -balance, owedToYou: true }
    : { label: "You owe", amount: balance, owedToYou: false };
};

export const PayslipRow = memo(function PayslipRow({ period }: { period: PayrollPeriod }) {
  const deductions = period.tds + period.employeePf + period.employeeSsf;
  const parts = [
    period.tds > 0 && `TDS ${formatRs(period.tds)}`,
    period.employeePf > 0 && `PF ${formatRs(period.employeePf)}`,
    period.employeeSsf > 0 && `SSF ${formatRs(period.employeeSsf)}`,
  ].filter(Boolean);

  return (
    <div className={cardClass}>
      <div className="mt-0.5 p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950">
        <Banknote className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          {BS_MONTHS_EN[period.bsMonth - 1]} {period.bsYear}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400">Gross {formatRs(period.grossSalary)}</p>
        {deductions > 0 && (
          <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate">
            − {formatRs(deductions)} ({parts.join(", ")})
          </p>
        )}
      </div>
      <div className="text-right shrink-0">
        <p className="text-[10px] text-gray-400">Net pay</p>
        <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{formatRs(period.netPay)}</p>
      </div>
    </div>
  );
});

export const SalaryLedgerRow = memo(function SalaryLedgerRow({ entry }: { entry: PartyLedgerEntry }) {
  const isCredit = entry.credit > 0;
  const amount = isCredit ? entry.credit : entry.debit;
  const Icon = isCredit ? ArrowDownLeft : ArrowUpRight;
  const balance = describeStaffBalance(entry.balance);

  return (
    <div className={cn(cardClass, entry.isReversed && "opacity-60")}>
      <div className={cn("mt-0.5 p-1.5 rounded-lg", isCredit ? "bg-green-50 dark:bg-green-950" : "bg-blue-50 dark:bg-blue-950")}>
        <Icon className={cn("h-3.5 w-3.5", isCredit ? "text-green-600 dark:text-green-400" : "text-blue-600 dark:text-blue-400")} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-medium text-gray-900 dark:text-gray-100 truncate", entry.isReversed && "line-through")}>
          {entry.description || entry.account.name}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
          {entry.voucherNumber} • {formatEntryDate(entry.date)}
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className={cn("text-sm font-semibold", isCredit ? "text-green-600 dark:text-green-400" : "text-blue-600 dark:text-blue-400")}>
          {isCredit ? "+" : "−"}
          {formatRs(amount)}
        </p>
        <p className="text-[10px] text-gray-400">
          {balance.amount > 0 ? `${balance.label}: ${formatRs(balance.amount)}` : balance.label}
        </p>
      </div>
    </div>
  );
});
