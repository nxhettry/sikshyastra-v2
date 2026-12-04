import type { StudentDharauti } from "@/service/student-pwa/api";
import { formatEntryDate, formatRs } from "../format";

const ACTION_LABELS: Record<string, string> = {
  deposit: "Deposit",
  settlement: "Applied to fee dues",
  refund: "Refund",
  forfeiture: "Forfeiture",
  void: "Deposit reversal",
  reversal: "Journal reversal",
};

export function DharautiView({ dharauti }: { dharauti?: StudentDharauti }) {
  if (!dharauti) return <p role="status">Dharauti details are unavailable. Please refresh to try again.</p>;

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-blue-100 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 p-4">
        <h2 className="text-sm font-semibold">Dharauti (Security Deposit)</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Current held balance</p>
        <p className="text-xl font-bold text-blue-700 dark:text-blue-300">{formatRs(dharauti.balance)}</p>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
          Your deposit remains separate from fee dues until the school applies it toward fees.
          This balance and history cover all academic years.
        </p>
      </div>
      {dharauti.transactions.length === 0 && (
        <p className="text-center text-sm text-gray-500 py-8">No Dharauti transactions yet</p>
      )}
      {dharauti.transactions.map((transaction) => (
        <div key={transaction.id} className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold break-words">{ACTION_LABELS[transaction.type] ?? transaction.type}</p>
            {transaction.isVoided && <span className="text-xs font-semibold text-red-600 dark:text-red-400">VOIDED</span>}
            {transaction.description && <p className="text-xs text-gray-600 dark:text-gray-400 break-words mt-1">{transaction.description}</p>}
            <p className="text-xs text-gray-500 mt-1">{formatEntryDate(transaction.createdAt)}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[10px] text-gray-500">{transaction.amount < 0 ? "Deducted" : "Added"}</p>
            <p className="text-sm font-semibold">{transaction.amount < 0 ? "−" : "+"}{formatRs(Math.abs(transaction.amount))}</p>
            <p className="text-[10px] text-gray-500">Balance after: {formatRs(transaction.runningBalance)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
