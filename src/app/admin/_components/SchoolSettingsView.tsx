"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AcademicYearsView } from "./AcademicYearsView";
import { CourseStructureView } from "./CourseStructureView";
import { FeeProcessingCard } from "./FeeProcessingCard";
import { CourseSessionsCard } from "./course-session/CourseSessionsCard";
import { FeeHeadsCard } from "./fee-structure/FeeHeadsCard";
import { FeeSettingsCard } from "./fee-structure/FeeSettingsCard";
import { SchoolProfileForm } from "./school-settings/SchoolProfileForm";
import { ScholarshipSchemesView } from "../accounting/components/ScholarshipSchemesView";
import { useScholarshipAccess } from "@/hooks/useScholarships";
import { useFeatures } from "@/hooks/useFeatures";
import { AUTO_BILLING_FEATURE } from "@/hooks/useAutoBilling";
import { usePermission } from "@/hooks/usePermission";

const FEE_RULE_PERMISSIONS = ["accounting:fee_rules:view", "accounting:fee_rules:manage"] as const;

// How long to wait after the last tab click before mirroring it to the URL —
// same debounce as MisView, for the same reason: local state renders the
// switch instantly, the URL sync is a best-effort mirror kept off the
// critical path so it can't race a navigation fired elsewhere on the page.
// See MEMORY: project_mis_dashboard_nav_race.
const URL_SYNC_DELAY_MS = 150;

const SETTINGS_TABS = ["profile", "scholarships", "fees", "academic-years", "academic-structure"] as const;
type SettingsTab = (typeof SETTINGS_TABS)[number];

export function SchoolSettingsView() {
  const { has: hasFeature } = useFeatures();
  const hasCourseStructure = hasFeature("course_structure_management");
  const autoBilling = hasFeature(AUTO_BILLING_FEATURE);
  const { canView: canViewScholarships } = useScholarshipAccess();
  const { has, hasAny } = usePermission();
  const canViewBillingSystem = hasAny(FEE_RULE_PERMISSIONS);
  const canManageFeeHeads = has("accounting:fee_rules:manage");
  const canManageFeeSettings = has("accounting:settings:manage");
  const visibleTabs = useMemo(
    () =>
      SETTINGS_TABS.filter(
        (tab) =>
          (tab !== "academic-structure" || hasCourseStructure) &&
          (tab !== "scholarships" || canViewScholarships),
      ),
    [hasCourseStructure, canViewScholarships],
  );

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const normalizeTab = useCallback(
    (raw: string | null): SettingsTab =>
      raw && (visibleTabs as readonly string[]).includes(raw) ? (raw as SettingsTab) : "profile",
    [visibleTabs],
  );

  const urlTab = normalizeTab(searchParams.get("tab"));

  // Local state is the source of truth for what's rendered — see MisView /
  // the memory note above for why the URL is only a best-effort mirror.
  const [activeTab, setActiveTabState] = useState<SettingsTab>(urlTab);
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setActiveTabState((current) => (current === urlTab ? current : urlTab));
  }, [urlTab]);

  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    };
  }, []);

  const setActiveTab = useCallback(
    (tab: string) => {
      const nextTab = normalizeTab(tab);
      setActiveTabState(nextTab);

      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = setTimeout(() => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("tab", nextTab);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      }, URL_SYNC_DELAY_MS);
    },
    [normalizeTab, router, pathname, searchParams],
  );

  const tabLabels: Record<SettingsTab, string> = {
    profile: "Profile",
    scholarships: "Scholarships",
    fees: "Fee Processing",
    "academic-years": "Years & Terms",
    "academic-structure": "Academic Structure",
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          School Settings
        </h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Manage school-level setup and academic year configuration
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b bg-transparent p-0">
          {visibleTabs.map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
            >
              {tabLabels[tab]}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <SchoolProfileForm />
        </TabsContent>

        {canViewScholarships && (
          <TabsContent value="scholarships" className="mt-4">
            <Card className="p-5 dark:border-gray-700 dark:bg-gray-800">
              <ScholarshipSchemesView />
            </Card>
          </TabsContent>
        )}

        <TabsContent value="fees" className="mt-4">
          <Card className="p-5 dark:border-gray-700 dark:bg-gray-800">
            <div className="mb-5">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {autoBilling ? "Fee Processing" : "Fees"}
              </h3>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                {autoBilling ? (
                  <>
                Fees are auto-charged on the 1st of each month: each course is billed at the
                start of every cycle in its session (monthly, quarterly, half-yearly,
                semester-wise or annual). Use this panel to set up sessions, fee heads and
                due dates, trigger processing manually or backfill a past month.
                  </>
                ) : (
                  "Fees are posted through Bulk Charges. Manage the fee heads they use and document numbering here."
                )}
              </p>
            </div>
            {canViewBillingSystem && autoBilling && (
              <div className="mb-6 border-b border-gray-100 pb-6 dark:border-gray-700">
                <CourseSessionsCard />
              </div>
            )}
            {canViewBillingSystem && (
              <div className="mb-6 grid gap-6 border-b border-gray-100 pb-6 dark:border-gray-700 lg:grid-cols-2">
                <FeeHeadsCard canManage={canManageFeeHeads} />
                <FeeSettingsCard canManage={canManageFeeSettings} />
              </div>
            )}
            {autoBilling && <FeeProcessingCard />}
          </Card>
        </TabsContent>

        <TabsContent value="academic-years" className="mt-4">
          <AcademicYearsView />
        </TabsContent>

        {hasCourseStructure && (
          <TabsContent value="academic-structure" className="mt-4">
            <Card className="p-5 dark:border-gray-700 dark:bg-gray-800">
              <CourseStructureView />
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
