"use client";

import { useCallback, useState } from "react";
import { ArrowLeft, FileSpreadsheet, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDeviceSummary } from "@/hooks/useAttendanceDevice";
import { usePermission } from "@/hooks/usePermission";
import type { DevicePerson } from "@/service/attendance-device/api";
import { BulkLinkDialog } from "./BulkLinkDialog";
import { BulkToolsTab } from "./BulkToolsTab";
import { DeviceIdsTab } from "./DeviceIdsTab";
import { LinkDialog, LinkDialogTarget } from "./LinkDialog";
import { PunchesTab } from "./PunchesTab";
import { SummaryCards } from "./SummaryCards";
import { UnlinkDialog } from "./UnlinkDialog";
import { UnlinkedPeopleTab } from "./UnlinkedPeopleTab";
import { useUrlState } from "./useUrlState";

const SUB_TABS = [
  { key: "punches", label: "Punches" },
  { key: "ids", label: "Device IDs" },
  { key: "unlinked", label: "Unlinked people" },
  { key: "bulk", label: "Bulk tools" },
] as const;

type SubTab = (typeof SUB_TABS)[number]["key"];

const isSubTab = (value: string): value is SubTab => SUB_TABS.some((tab) => tab.key === value);

export function BiometricDeviceView({ onBack }: { onBack?: () => void }) {
  const { has } = usePermission();
  const canManage = has("attendance:devices");
  const { get, set } = useUrlState();
  const rawSub = get("sub");
  const sub: SubTab = isSubTab(rawSub) ? rawSub : "punches";

  const { data: summary, isLoading: summaryLoading } = useDeviceSummary();
  const [linkTarget, setLinkTarget] = useState<LinkDialogTarget | null>(null);
  const [unlinkPerson, setUnlinkPerson] = useState<DevicePerson | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);

  // Filters belong to one sub-tab, so switching keeps only the tab itself.
  const changeSub = useCallback(
    (next: string) => {
      const cleared = Object.fromEntries(
        ["page", "size", "q", "linked", "type", "classId", "sectionId", "departmentId", "from", "to", "device", "tool"].map(
          (key) => [key, undefined]
        )
      );
      set({ ...cleared, sub: next === "punches" ? undefined : next });
    },
    [set]
  );

  const closeLink = useCallback(() => setLinkTarget(null), []);
  const closeUnlink = useCallback(() => setUnlinkPerson(null), []);
  const openCsv = useCallback(() => setCsvOpen(true), []);
  const closeCsv = useCallback(() => setCsvOpen(false), []);

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {onBack && (
            <Button variant="outline" size="icon" onClick={onBack} className="dark:border-gray-700">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Biometric device</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              See punches from the device and link each device ID to a student or staff member.
            </p>
          </div>
        </div>
        {canManage && sub === "ids" && (
          <Button variant="outline" className="w-full gap-2 sm:w-auto" onClick={openCsv}>
            <FileSpreadsheet className="h-4 w-4" /> Bulk link from file
          </Button>
        )}
      </div>

      {summaryLoading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : (
        summary && <SummaryCards summary={summary} />
      )}

      <Tabs value={sub} onValueChange={changeSub}>
        <div className="overflow-x-auto">
          <TabsList>
            {SUB_TABS.map((tab) => (
              <TabsTrigger key={tab.key} value={tab.key}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>

      {sub === "punches" && <PunchesTab canManage={canManage} onOpenLink={setLinkTarget} />}
      {sub === "ids" && <DeviceIdsTab canManage={canManage} onOpenLink={setLinkTarget} onUnlink={setUnlinkPerson} />}
      {sub === "unlinked" && <UnlinkedPeopleTab canManage={canManage} onOpenLink={setLinkTarget} />}
      {sub === "bulk" && <BulkToolsTab canManage={canManage} onOpenCsv={openCsv} />}

      <LinkDialog target={linkTarget} onClose={closeLink} />
      <UnlinkDialog person={unlinkPerson} onClose={closeUnlink} />
      <BulkLinkDialog open={csvOpen} onClose={closeCsv} />
    </div>
  );
}
