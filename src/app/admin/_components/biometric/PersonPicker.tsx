"use client";

import { memo, useState } from "react";
import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { usePeopleSearch } from "@/hooks/useAttendanceDevice";
import type { DevicePerson } from "@/service/attendance-device/api";
import { cn } from "@/lib/utils";
import { PersonCell } from "./PersonCell";
import { PersonScopeFilters, PersonScopeValue } from "./PersonScopeFilters";
import { SearchInput } from "./SearchInput";

interface PersonPickerProps {
  selected: DevicePerson | null;
  onSelect: (person: DevicePerson) => void;
  /** People already linked to another device ID can't be picked. */
  excludeUserId?: string;
}

const PersonOption = memo(function PersonOption({
  person,
  selected,
  onSelect,
}: {
  person: DevicePerson;
  selected: boolean;
  onSelect: (person: DevicePerson) => void;
}) {
  const linked = Boolean(person.biometricId);
  return (
    <button
      type="button"
      disabled={linked}
      onClick={() => onSelect(person)}
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left",
        selected ? "bg-blue-50 ring-1 ring-blue-500 dark:bg-blue-950" : "hover:bg-gray-50 dark:hover:bg-gray-700",
        linked && "cursor-not-allowed opacity-60 hover:bg-transparent"
      )}
    >
      <PersonCell person={person} />
      {linked ? (
        <span className="flex shrink-0 items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-3.5 w-3.5" />
          Has #{person.biometricId}
        </span>
      ) : (
        selected && <Check className="h-4 w-4 shrink-0 text-blue-600" />
      )}
    </button>
  );
});

export function PersonPicker({ selected, onSelect, excludeUserId }: PersonPickerProps) {
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState<PersonScopeValue>({});
  const { data, isFetching } = usePeopleSearch({ ...scope, search: search || undefined });
  const people = (data ?? []).filter((person) => person.id !== excludeUserId);

  return (
    <div className="space-y-2">
      <SearchInput value={search} onChange={setSearch} placeholder="Search name, admission no., phone" />
      <PersonScopeFilters value={scope} onChange={setScope} allowAllTypes />
      <div className="max-h-64 space-y-1 overflow-y-auto rounded-md border p-1 dark:border-gray-700">
        {isFetching && !data ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : people.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">No one matches.</p>
        ) : (
          people.map((person) => (
            <PersonOption key={person.id} person={person} selected={selected?.id === person.id} onSelect={onSelect} />
          ))
        )}
      </div>
      <p className="text-xs text-gray-500">Showing up to 20 matches. People who already have a device ID can't be picked.</p>
    </div>
  );
}
