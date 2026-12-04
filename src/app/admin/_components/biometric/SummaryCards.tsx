"use client";

import { memo } from "react";
import { AlertTriangle, Fingerprint, GraduationCap, HelpCircle, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { DeviceSummary } from "@/service/attendance-device/api";
import { useCalendarSystem } from "@/hooks/useCalendarSystem";
import { isWeekend } from "@/lib/attendance/days";
import { todayKey } from "@/lib/calendar";
import { formatDateTime, isStale, plural } from "./format";


const Stat = memo(function Stat({
  icon: Icon,
  label,
  value,
  hint,
  tone = "default",
}: {
  icon: typeof Users;
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "warn";
}) {
  return (
    <Card className="p-4 dark:border-gray-700 dark:bg-gray-800">
      <div className="flex items-center gap-3">
        <div
          className={
            tone === "warn"
              ? "rounded-full bg-amber-100 p-2 text-amber-600 dark:bg-amber-900 dark:text-amber-300"
              : "rounded-full bg-blue-100 p-2 text-blue-600 dark:bg-blue-900 dark:text-blue-300"
          }
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
          <p className="text-lg font-semibold text-gray-900 dark:text-white">{value}</p>
          {hint && <p className="truncate text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
        </div>
      </div>
    </Card>
  );
});

const latest = (...values: Array<string | null>) =>
  values.filter((value): value is string => Boolean(value)).sort().at(-1) ?? null;

export const SummaryCards = memo(function SummaryCards({ summary }: { summary: DeviceSummary }) {
  const lastSeen = latest(summary.lastSyncAt, ...summary.devices.map((device) => device.deviceUsersSyncedAt));
  const system = useCalendarSystem();
  const offline = summary.devices.length > 0 && isStale(lastSeen) && !isWeekend(todayKey());

  return (
    <div className="space-y-3">
      {offline && (
        <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Nothing has arrived from the school PC since {formatDateTime(system, lastSeen)}. Check that the PC is on and the attendance
            agent service is running.
          </p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          icon={GraduationCap}
          label="Students linked"
          value={`${summary.students.linked.toLocaleString()} / ${(summary.students.linked + summary.students.unlinked).toLocaleString()}`}
          hint={`${summary.students.unlinked.toLocaleString()} without a device ID`}
        />
        <Stat
          icon={Users}
          label="Staff linked"
          value={`${summary.staff.linked.toLocaleString()} / ${(summary.staff.linked + summary.staff.unlinked).toLocaleString()}`}
          hint={`${summary.staff.unlinked.toLocaleString()} without a device ID`}
        />
        <Stat
          icon={HelpCircle}
          label="Unknown device IDs"
          value={summary.unknownDeviceIds.toLocaleString()}
          hint={plural(summary.unlinkedPunches, "unlinked punch", "unlinked punches")}
          tone={summary.unknownDeviceIds > 0 ? "warn" : "default"}
        />
        <Stat
          icon={Fingerprint}
          label="Punches today"
          value={summary.punchesToday.toLocaleString()}
          hint={lastSeen ? `Last upload ${formatDateTime(system, lastSeen)}` : "No uploads yet"}
        />
      </div>
    </div>
  );
});
