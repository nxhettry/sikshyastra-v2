"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { todayBs } from "./lib/bs-format";

import { AccountingDashboard } from "./components/AccountingDashboard";
import { AdmissionWizard } from "./components/AdmissionWizard";
import { PaymentCollection } from "./components/PaymentCollection";
import { StudentAccountManagement } from "./components/StudentAccountManagement";
import { FeeRulesManagement } from "./components/FeeRulesManagement";
import { ReportsAnalytics } from "./components/ReportsAnalytics";
import { BulkCharges } from "./components/BulkCharges";
import { BulkOutstandingBalances } from "./components/BulkOutstandingBalances";
import { MonthlyInvoices } from "./components/MonthlyInvoices";
import { DemandNotices } from "./components/DemandNotices";
import { OverdueInstallments } from "./components/OverdueInstallments";
import { useAutoBilling } from "@/hooks/useAutoBilling";

const VIEWS = [
  "dashboard",
  "admission",
  "payments",
  "bulk_charges",
  "outstanding_balances",
  "overdue",
  "students",
  "fee_rules",
  "reports",
  "invoices",
  "demand_notices",
] as const;

type View = (typeof VIEWS)[number];

const DEFAULT_VIEW: View = "dashboard";

/** Views that only exist while the school bills from fee rules. */
const AUTO_BILLING_VIEWS = new Set<View>(["overdue", "fee_rules", "invoices"]);

const isView = (v: string | null): v is View =>
  !!v && (VIEWS as readonly string[]).includes(v);

export function NewAccountingManagement() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Source of truth for the active tab is the ?tab= URL param so reloads,
  // deep-links and back/forward navigation preserve state. We mirror it into
  // local state for SSR-friendly first paint.
  const tabParam = searchParams?.get("tab") ?? null;
  const studentParam = searchParams?.get("studentId") ?? null;

  const initialView: View = isView(tabParam) ? tabParam : DEFAULT_VIEW;
  const [view, setView] = useState<View>(initialView);
  const [preselectedStudentId, setPreselectedStudentId] = useState<
    string | undefined
  >(studentParam ?? undefined);

  // Keep local state in sync if the URL changes (e.g. back/forward, deep link).
  useEffect(() => {
    if (isView(tabParam) && tabParam !== view) {
      setView(tabParam);
    } else if (!tabParam && view !== DEFAULT_VIEW) {
      setView(DEFAULT_VIEW);
    }
    setPreselectedStudentId(studentParam ?? undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabParam, studentParam]);

  const writeUrl = useCallback(
    (nextView: View, opts?: { studentId?: string }) => {
      const params = new URLSearchParams(searchParams?.toString() ?? "");
      if (nextView === DEFAULT_VIEW) {
        params.delete("tab");
      } else {
        params.set("tab", nextView);
      }
      if (opts?.studentId) {
        params.set("studentId", opts.studentId);
      } else {
        params.delete("studentId");
      }
      const qs = params.toString();
      router.replace(qs ? `?${qs}` : "?", { scroll: false });
    },
    [router, searchParams]
  );

  const handleTabChange = (v: string) => {
    if (!isView(v)) return;
    setView(v);
    setPreselectedStudentId(undefined);
    writeUrl(v);
  };

  const autoBilling = useAutoBilling();
  const activeView = !autoBilling && AUTO_BILLING_VIEWS.has(view) ? DEFAULT_VIEW : view;

  const navigateToStudentLedger = (studentId: string) => {
    setView("students");
    setPreselectedStudentId(studentId);
    writeUrl("students", { studentId });
  };

  const tabs = useMemo(
    () => [
      { value: "dashboard" as View, label: "Dashboard" },
      { value: "admission" as View, label: "New Admission" },
      { value: "payments" as View, label: "Collect Payment" },
      { value: "bulk_charges" as View, label: "Bulk Charges" },
      { value: "outstanding_balances" as View, label: "Outstanding Balances" },
      { value: "overdue" as View, label: "Overdue" },
      { value: "students" as View, label: "Student Ledger" },
      { value: "fee_rules" as View, label: "Fee Setup" },
      { value: "reports" as View, label: "Reports" },
      { value: "invoices" as View, label: "Monthly Invoices" },
      { value: "demand_notices" as View, label: "Fee Bills" },
    ].filter((t) => autoBilling || !AUTO_BILLING_VIEWS.has(t.value)),
    [autoBilling]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Accounting Management
          </h1>
          <p className="text-muted-foreground">
            Manage admissions, fee rules, collections, student ledgers, and
            reports
          </p>
        </div>
        <span className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2.5 py-1 font-medium">
          {todayBs()}
        </span>
      </div>

      <Tabs value={activeView} onValueChange={handleTabChange} className="w-full">
        <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b bg-transparent p-0">
          {tabs.map((t) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
              className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Only the active tab mounts — every tab manages its own queries, so
            switching tabs unmounts the previous one and stops its fetches. */}
        {activeView === "dashboard" && (
          <TabsContent value="dashboard" className="mt-4">
            <AccountingDashboard
              onNavigate={(v) => isView(v) && handleTabChange(v)}
            />
          </TabsContent>
        )}
        {activeView === "admission" && (
          <TabsContent value="admission" className="mt-4">
            <AdmissionWizard onDone={navigateToStudentLedger} />
          </TabsContent>
        )}
        {activeView === "payments" && (
          <TabsContent value="payments" className="mt-4">
            <PaymentCollection />
          </TabsContent>
        )}
        {activeView === "bulk_charges" && (
          <TabsContent value="bulk_charges" className="mt-4">
            <BulkCharges />
          </TabsContent>
        )}
        {activeView === "outstanding_balances" && (
          <TabsContent value="outstanding_balances" className="mt-4">
            <BulkOutstandingBalances />
          </TabsContent>
        )}
        {activeView === "overdue" && (
          <TabsContent value="overdue" className="mt-4">
            <OverdueInstallments onOpenStudent={navigateToStudentLedger} />
          </TabsContent>
        )}
        {activeView === "students" && (
          <TabsContent value="students" className="mt-4">
            <StudentAccountManagement
              initialStudentId={preselectedStudentId}
              onNavigateToAdmission={() => handleTabChange("admission")}
            />
          </TabsContent>
        )}
        {activeView === "fee_rules" && (
          <TabsContent value="fee_rules" className="mt-4">
            <FeeRulesManagement />
          </TabsContent>
        )}
        {activeView === "reports" && (
          <TabsContent value="reports" className="mt-4">
            <ReportsAnalytics />
          </TabsContent>
        )}
        {activeView === "invoices" && (
          <TabsContent value="invoices" className="mt-4">
            <MonthlyInvoices />
          </TabsContent>
        )}
        {activeView === "demand_notices" && (
          <TabsContent value="demand_notices" className="mt-4">
            <DemandNotices />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

export { NewAccountingManagement as AccountingManagementNew };
