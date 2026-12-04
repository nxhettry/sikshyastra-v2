"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Database } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { studentRecordsApi } from "@/service/student-records/api";
import { DashboardStats } from "./DashboardStats";
import { RecentLogbooks } from "./RecentLogbooks";
import { RecentUsers } from "./RecentUsers";
import { StudentRecordsView } from "./StudentRecordsView";
import { PendingAdmissionsView } from "./PendingAdmissionsView";
import { PromotionView } from "./PromotionView";

const VALID_TABS = ["overview", "students", "pending-admissions", "promotion"] as const;
type MisTab = (typeof VALID_TABS)[number];

const normalizeTab = (raw: string | null): MisTab =>
  raw && (VALID_TABS as readonly string[]).includes(raw) ? (raw as MisTab) : "overview";

// How long to wait after the last tab click before mirroring it to the URL.
// Tab switches render from local state immediately; this only keeps the URL
// shareable/deep-linkable without letting every click race a router.replace()
// against navigations fired elsewhere on the page (e.g. a sidebar link away
// from MIS). See MEMORY: project_mis_dashboard_nav_race.
const URL_SYNC_DELAY_MS = 150;

export function MisView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [focusStudentId, setFocusStudentId] = useState<string | undefined>();

  const urlTab = normalizeTab(searchParams.get("tab"));

  // Local state is the source of truth for what's rendered, so clicking a
  // tab is instant and can't be clobbered by a slower, earlier-fired
  // navigation elsewhere resolving out of order. The URL is a best-effort
  // mirror kept in sync below.
  const [activeTab, setActiveTabState] = useState<MisTab>(urlTab);
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Picks up external URL changes (back/forward, a pasted deep link). A no-op
  // when the URL just caught up to a tab we already set locally.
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
      // Cleared on unmount above, so navigating away from MIS before this
      // fires cancels the sync instead of letting it land late and stomp
      // whatever route the user actually navigated to.
      syncTimeoutRef.current = setTimeout(() => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("tab", nextTab);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      }, URL_SYNC_DELAY_MS);
    },
    [router, pathname, searchParams],
  );

  const { data: pendingData } = useQuery({
    queryKey: ["student-records", "pending-count"],
    queryFn: () => studentRecordsApi.getAll({ status: "pending_admission", limit: 1 }),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const pendingCount = pendingData?.pagination.total ?? 0;

  const handleNavigateToStudent = useCallback(
    (studentId: string) => {
      setFocusStudentId(studentId);
      setActiveTab("students");
    },
    [setActiveTab],
  );

  const handleFocusConsumed = useCallback(() => {
    setFocusStudentId(undefined);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300">
          <Database className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            MIS
          </h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Management information and student monitoring
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b bg-transparent p-0">
          <TabsTrigger
            value="overview"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Overview
          </TabsTrigger>
          <TabsTrigger
            value="students"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Students
          </TabsTrigger>
          <TabsTrigger
            value="pending-admissions"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Pending Admissions
            {pendingCount > 0 && (
              <Badge className="ml-2 bg-violet-100 text-violet-700 hover:bg-violet-100">
                {pendingCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="promotion"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Promotion
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-6">
          <DashboardStats />
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <RecentUsers />
            <RecentLogbooks />
          </div>
        </TabsContent>

        <TabsContent value="students" className="mt-4">
          <StudentRecordsView
            focusStudentId={focusStudentId}
            onFocusConsumed={handleFocusConsumed}
          />
        </TabsContent>

        <TabsContent value="pending-admissions" className="mt-4">
          <PendingAdmissionsView onNavigateToStudent={handleNavigateToStudent} />
        </TabsContent>

        <TabsContent value="promotion" className="mt-4">
          <PromotionView />
        </TabsContent>
      </Tabs>
    </div>
  );
}
