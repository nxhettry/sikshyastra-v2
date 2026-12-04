"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Wallet } from "lucide-react";
import type { FeeAdmissionSummary, StudentFeeAccount } from "@/service/student-pwa/api";
import { FeesSummaryCard } from "../FeesSummaryCard";
import { ChipTabs, type ChipTabOption } from "../ChipTabs";
import { FeeChargeRow, FeeLedgerRow, FeeReceiptRow } from "./FeeRows";
import { DharautiView } from "./DharautiView";

type FeeTab = "dues" | "ledger" | "receipts" | "dharauti";

interface FeeAccountViewProps {
  account?: StudentFeeAccount;
  isLoading: boolean;
  isSwitching?: boolean;
  onAdmissionChange: (admissionId: string) => void;
}

const refName = (ref: FeeAdmissionSummary["classId"]) => (typeof ref === "object" && ref ? ref.name : "");

const admissionLabel = (admission: FeeAdmissionSummary) => {
  const className = refName(admission.classId);
  return className ? `${admission.academicYear} · ${className}` : admission.academicYear;
};

function FeeAccountSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-28 bg-gray-100 dark:bg-gray-900 rounded-2xl" />
      <div className="h-9 bg-gray-100 dark:bg-gray-900 rounded-full w-56" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-14 bg-gray-100 dark:bg-gray-900 rounded-xl" />
      ))}
    </div>
  );
}

function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
      <Wallet className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-700" />
      <p className="text-gray-500 dark:text-gray-400 font-medium">{title}</p>
      {hint && <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">{hint}</p>}
    </div>
  );
}

function RowList({ empty, children }: { empty: string; children: ReactNode[] }) {
  if (children.length === 0) return <EmptyState title={empty} />;
  return <div className="space-y-2">{children}</div>;
}

export function FeeAccountView({ account, isLoading, isSwitching, onAdmissionChange }: FeeAccountViewProps) {
  const [tab, setTab] = useState<FeeTab>("dues");

  const admission = account?.admission ?? null;
  const history = account?.admissionsHistory;

  const yearOptions = useMemo<ChipTabOption<string>[]>(
    () => (history ?? []).map((a) => ({ value: a.id, label: admissionLabel(a) })),
    [history]
  );

  // Newest first reads naturally on a phone; the API returns oldest first.
  const ledger = useMemo(() => [...(account?.ledgerEntries ?? [])].reverse(), [account?.ledgerEntries]);

  const charges = useMemo(() => ledger.filter((entry) => entry.entryType === "charge"), [ledger]);
  const receipts = account?.receipts ?? [];

  const tabOptions = useMemo<ChipTabOption<FeeTab>[]>(
    () => [
      { value: "dues", label: "Dues" },
      { value: "ledger", label: "Ledger" },
      { value: "receipts", label: "Receipts", badge: receipts.length },
      { value: "dharauti", label: "Dharauti" },
    ],
    [receipts.length]
  );

  if (isLoading && !account) return <FeeAccountSkeleton />;
  if (!account) return <EmptyState title="Fee account unavailable" hint="Please refresh to try again" />;

  return (
    <div className={isSwitching ? "space-y-4 opacity-60 transition-opacity" : "space-y-4 transition-opacity"}>
      {tab !== "dharauti" && admission && yearOptions.length > 1 && (
        <ChipTabs options={yearOptions} value={admission.id} onChange={onAdmissionChange} />
      )}

      {tab !== "dharauti" && admission && <FeesSummaryCard
        currentBalance={account?.balance.currentBalance ?? admission.currentBalance}
        totalCharges={admission.totalCharges}
        totalPaid={admission.totalPaid}
        totalDiscounts={admission.totalDiscounts}
        advanceCredit={account?.balance.advanceCredit}
      />}

      <ChipTabs options={tabOptions} value={tab} onChange={setTab} />

      {tab === "dues" && (
        <RowList empty="Nothing billed yet">
          {charges.map((entry) => (
            <FeeChargeRow key={entry.id} entry={entry} />
          ))}
        </RowList>
      )}
      {tab === "ledger" && (
        <RowList empty="No ledger entries">
          {ledger.map((entry) => (
            <FeeLedgerRow key={entry.id} entry={entry} />
          ))}
        </RowList>
      )}
      {tab === "receipts" && (
        <RowList empty="No payments recorded">
          {receipts.map((receipt) => (
            <FeeReceiptRow key={receipt.id} receipt={receipt} />
          ))}
        </RowList>
      )}
      {tab === "dharauti" && <DharautiView dharauti={account.dharauti} />}
    </div>
  );
}
