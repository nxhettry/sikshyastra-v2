"use client";

import { memo } from "react";
import { Receipt, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FeeReceipt, LedgerEntry } from "@/service/student-pwa/api";
import { formatBsMonthLabel } from "@/lib/bs-format";
import { formatEntryDate, formatRs } from "../format";

const CREDIT_TYPES = new Set(["payment", "discount", "scholarship"]);

const ENTRY_COLOR: Record<string, string> = {
  charge: "text-red-600 dark:text-red-400",
  adjustment: "text-amber-600 dark:text-amber-400",
  payment: "text-green-600 dark:text-green-400",
  discount: "text-blue-600 dark:text-blue-400",
  scholarship: "text-purple-600 dark:text-purple-400",
};

const MONTH_KEY = /^\d{4}-\d{2}$/;

const cardClass =
  "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3 flex items-start gap-3";

export const FeeLedgerRow = memo(function FeeLedgerRow({ entry }: { entry: LedgerEntry }) {
  const type = (entry.entryType || "").toLowerCase();
  const isCredit = CREDIT_TYPES.has(type);
  const color = ENTRY_COLOR[type] ?? "text-gray-600 dark:text-gray-300";
  const Icon = isCredit ? TrendingUp : TrendingDown;
  const periodLabel = entry.period && MONTH_KEY.test(entry.period) ? formatBsMonthLabel(entry.period) : null;

  return (
    <div className={cardClass}>
      <div className={cn("mt-0.5 p-1.5 rounded-lg", isCredit ? "bg-green-50 dark:bg-green-950" : "bg-red-50 dark:bg-red-950")}>
        <Icon className={cn("h-3.5 w-3.5", color)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{entry.description}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {periodLabel && `${periodLabel} • `}
          {formatEntryDate(entry.entryDate)}
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className={cn("text-sm font-semibold", color)}>
          {isCredit ? "−" : "+"}
          {formatRs(entry.amount)}
        </p>
        <p className="text-[10px] text-gray-400">
          {entry.runningBalance > 0 ? `Bal: ${formatRs(entry.runningBalance)}` : "Cleared"}
        </p>
      </div>
    </div>
  );
});

export const FeeReceiptRow = memo(function FeeReceiptRow({ receipt }: { receipt: FeeReceipt }) {
  return (
    <div className={cn(cardClass, receipt.isVoided && "opacity-60")}>
      <div className="mt-0.5 p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950">
        <Receipt className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className={cn("text-sm font-medium text-gray-900 dark:text-gray-100 truncate", receipt.isVoided && "line-through")}>
            #{receipt.receiptNo}
          </p>
          {receipt.isVoided && (
            <span className="px-1.5 py-0.5 rounded bg-red-50 dark:bg-red-950 text-[10px] font-semibold text-red-600 dark:text-red-400">
              VOIDED
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
          {receipt.paymentMethod?.replace(/_/g, " ")} • {formatEntryDate(receipt.paymentDate)}
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-semibold text-green-600 dark:text-green-400">{formatRs(receipt.amountPaid)}</p>
        <p className="text-[10px] text-gray-400">Bal after: {formatRs(receipt.closingBalance)}</p>
      </div>
    </div>
  );
});

export const FeeChargeRow = memo(function FeeChargeRow({ entry }: { entry: LedgerEntry }) {
  return (
    <div className={cardClass}>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 break-words">{entry.description}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatEntryDate(entry.entryDate)}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-[10px] text-gray-500">{entry.amount < 0 ? "Charge adjustment" : "Charged"}</p>
        <p className="text-sm font-semibold">{formatRs(entry.amount)}</p>
      </div>
    </div>
  );
});
