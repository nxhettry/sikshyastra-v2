"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Wallet } from "lucide-react";
import { BottomNav } from "../_components/BottomNav";
import { PwaPageHeader } from "@/components/pwa/PwaPageHeader";
import { ChipTabs, type ChipTabOption } from "@/components/pwa/ChipTabs";
import { SalarySummaryCard } from "@/components/pwa/salary/SalarySummaryCard";
import { PayslipRow, SalaryLedgerRow } from "@/components/pwa/salary/SalaryRows";
import { useMyPayroll, useMyStaffLedger } from "@/hooks/usePayroll";
import { useAuth } from "@/hooks/useAuth";

type SalaryTab = "payslips" | "ledger";

const TABS: ChipTabOption<SalaryTab>[] = [
  { value: "payslips", label: "Payslips" },
  { value: "ledger", label: "Ledger" },
];

function Skeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="h-36 bg-gray-100 dark:bg-gray-900 rounded-2xl" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 bg-gray-100 dark:bg-gray-900 rounded-xl" />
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

export default function SalaryPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<SalaryTab>("payslips");

  const { data: payroll, isLoading, isError } = useMyPayroll(Boolean(user));
  // The ledger is heavier and secondary, so it's only fetched once opened.
  const { data: ledger, isLoading: ledgerLoading } = useMyStaffLedger(tab === "ledger");

  const ledgerEntries = useMemo(() => [...(ledger?.entries ?? [])].reverse(), [ledger?.entries]);

  let content: ReactNode;
  if (isLoading || !user) {
    content = <Skeleton />;
  } else if (isError || !payroll) {
    content = <EmptyState title="Salary details are unavailable" hint="Payroll may not be enabled for your school" />;
  } else {
    content = (
      <div className="space-y-4">
        <SalarySummaryCard payroll={payroll} />
        <ChipTabs options={TABS} value={tab} onChange={setTab} />
        {tab === "payslips" && (
          <RowList empty="No salary has been accrued yet">
            {payroll.periods.map((period) => (
              <PayslipRow key={period.id} period={period} />
            ))}
          </RowList>
        )}
        {tab === "ledger" &&
          (ledgerLoading ? (
            <Skeleton />
          ) : (
            <RowList empty="No ledger entries">
              {ledgerEntries.map((entry, index) => (
                <SalaryLedgerRow key={`${entry.journalEntryId}-${index}`} entry={entry} />
              ))}
            </RowList>
          ))}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      <PwaPageHeader title="My Salary" subtitle="Payslips and salary ledger" />
      <main className="px-6">{content}</main>
      <BottomNav userRole={user?.role} />
    </div>
  );
}
