"use client";

import { memo } from "react";
import { BadgePercent, PiggyBank, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatRs } from "./format";

interface FeesSummaryCardProps {
  totalCharges?: number | null;
  totalPaid?: number | null;
  currentBalance?: number | null;
  totalDiscounts?: number | null;
  advanceCredit?: number | null;
  className?: string;
}

function SummaryStat({ icon: Icon, label, value }: { icon: typeof Wallet; label: string; value?: number | null }) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
      <div>
        <p className="text-[10px] text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">{formatRs(value)}</p>
      </div>
    </div>
  );
}

export const FeesSummaryCard = memo(function FeesSummaryCard({
  totalCharges,
  totalPaid,
  currentBalance,
  totalDiscounts,
  advanceCredit,
  className,
}: FeesSummaryCardProps) {
  const hasBalance = currentBalance != null && currentBalance > 0;

  return (
    <div
      className={cn(
        "rounded-2xl p-4",
        hasBalance
          ? "bg-red-50 dark:bg-red-950/40 border border-red-100 dark:border-red-900"
          : "bg-green-50 dark:bg-green-950/40 border border-green-100 dark:border-green-900",
        className
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Wallet
            className={cn(
              "h-4 w-4",
              hasBalance ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"
            )}
          />
          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Outstanding Balance</span>
        </div>
        <span
          className={cn(
            "text-xl font-bold",
            hasBalance ? "text-red-700 dark:text-red-300" : "text-green-700 dark:text-green-300"
          )}
        >
          {formatRs(currentBalance)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-200/60 dark:border-gray-700/40">
        <SummaryStat icon={TrendingDown} label="Total Charged" value={totalCharges} />
        <SummaryStat icon={TrendingUp} label="Total Paid" value={totalPaid} />
        {totalDiscounts != null && totalDiscounts > 0 && (
          <SummaryStat icon={BadgePercent} label="Discounts" value={totalDiscounts} />
        )}
        {advanceCredit != null && advanceCredit > 0 && (
          <SummaryStat icon={PiggyBank} label="Advance Credit" value={advanceCredit} />
        )}
      </div>
    </div>
  );
});
