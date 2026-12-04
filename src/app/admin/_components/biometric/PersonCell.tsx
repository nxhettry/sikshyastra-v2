"use client";

import { memo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { DevicePerson } from "@/service/attendance-device/api";
import { personPlace } from "./format";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

export const PersonCell = memo(function PersonCell({ person }: { person: DevicePerson }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar className="h-8 w-8 shrink-0">
        {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
        <AvatarFallback className="text-xs">{initials(person.fullname)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
          {person.fullname}
          {!person.isActive && <span className="ml-1 text-xs font-normal text-gray-500">(inactive)</span>}
        </p>
        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
          {personPlace(person)}
          {person.admissionNumber ? ` · ${person.admissionNumber}` : ""}
        </p>
      </div>
    </div>
  );
});
