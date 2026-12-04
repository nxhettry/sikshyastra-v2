"use client";

import { memo, useMemo, useState } from "react";
import { Check, Keyboard, Loader2 } from "lucide-react";
import { useDeviceIds } from "@/hooks/useAttendanceDevice";
import type { DeviceIdRow } from "@/service/attendance-device/api";
import { cn } from "@/lib/utils";
import { plural } from "./format";
import { SearchInput } from "./SearchInput";

export interface PickedDeviceId {
  deviceUserId: string;
  deviceName: string | null;
  /** null when not known, e.g. when opened from a single punch. */
  unlinkedPunchCount: number | null;
}

interface DeviceIdPickerProps {
  selected: PickedDeviceId | null;
  onSelect: (value: PickedDeviceId) => void;
}

const DEVICE_ID_PATTERN = /^[A-Za-z0-9-]{1,32}$/;

const DeviceIdOption = memo(function DeviceIdOption({
  row,
  selected,
  onSelect,
}: {
  row: DeviceIdRow;
  selected: boolean;
  onSelect: (value: PickedDeviceId) => void;
}) {
  const holder = row.linkedUser;
  return (
    <button
      type="button"
      disabled={Boolean(holder)}
      onClick={() =>
        onSelect({ deviceUserId: row.deviceUserId, deviceName: row.deviceName, unlinkedPunchCount: row.unlinkedPunchCount })
      }
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm",
        selected ? "bg-blue-50 ring-1 ring-blue-500 dark:bg-blue-950" : "hover:bg-gray-50 dark:hover:bg-gray-700",
        holder && "cursor-not-allowed opacity-60 hover:bg-transparent"
      )}
    >
      <div className="min-w-0">
        <p className="font-medium text-gray-900 dark:text-white">
          #{row.deviceUserId}
          {row.deviceName && <span className="ml-2 font-normal text-gray-600 dark:text-gray-300">{row.deviceName}</span>}
        </p>
        <p className="text-xs text-gray-500">
          {holder ? `Linked to ${holder.fullname}` : `${plural(row.unlinkedPunchCount, "unlinked punch", "unlinked punches")}`}
        </p>
      </div>
      {selected && <Check className="h-4 w-4 shrink-0 text-blue-600" />}
    </button>
  );
});

/** Unlinked device IDs first; an ID that hasn't punched yet can be typed in. */
export function DeviceIdPicker({ selected, onSelect }: DeviceIdPickerProps) {
  const [search, setSearch] = useState("");
  const { data, isFetching } = useDeviceIds({ linked: "all", search: search || undefined, page: 1, pageSize: 50 });

  const rows = useMemo(
    () => [...(data?.rows ?? [])].sort((a, b) => Number(Boolean(a.linkedUser)) - Number(Boolean(b.linkedUser))),
    [data]
  );
  const typedIsNew =
    DEVICE_ID_PATTERN.test(search) && !rows.some((row) => row.deviceUserId === search);

  return (
    <div className="space-y-2">
      <SearchInput value={search} onChange={setSearch} placeholder="Search device ID or name on device" />
      <div className="max-h-64 space-y-1 overflow-y-auto rounded-md border p-1 dark:border-gray-700">
        {typedIsNew && (
          <button
            type="button"
            onClick={() => onSelect({ deviceUserId: search, deviceName: null, unlinkedPunchCount: 0 })}
            className={cn(
              "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700",
              selected?.deviceUserId === search && "bg-blue-50 ring-1 ring-blue-500 dark:bg-blue-950"
            )}
          >
            <Keyboard className="h-4 w-4 text-gray-500" />
            Use device ID <span className="font-semibold">#{search}</span> (no punches yet)
          </button>
        )}
        {isFetching && !data ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : rows.length === 0 && !typedIsNew ? (
          <p className="py-6 text-center text-sm text-gray-500">No device IDs match. Type the ID shown on the device.</p>
        ) : (
          rows.map((row) => (
            <DeviceIdOption
              key={row.deviceUserId}
              row={row}
              selected={selected?.deviceUserId === row.deviceUserId}
              onSelect={onSelect}
            />
          ))
        )}
      </div>
    </div>
  );
}
