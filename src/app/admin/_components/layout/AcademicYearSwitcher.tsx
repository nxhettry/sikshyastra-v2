"use client";

import { Calendar, Check, ChevronDown, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAcademicYearContext } from "@/hooks/useAcademicYearContext";

export function AcademicYearSwitcher() {
  const { academicYears, isLoading, selectedYear, isViewingCurrent, setSelectedYearId } =
    useAcademicYearContext();

  if (isLoading || academicYears.length === 0) return null;

  const sorted = [...academicYears].sort((a, b) => b.title.localeCompare(a.title));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition-colors hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-700"
        >
          {isViewingCurrent ? (
            <Calendar className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          ) : (
            <History className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          )}
          <span
            key={selectedYear?._id}
            className="hidden font-medium text-gray-900 duration-150 animate-in fade-in slide-in-from-bottom-1 sm:inline dark:text-white"
          >
            {selectedYear?.title ?? "Select year"}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel className="text-xs font-normal text-gray-500 dark:text-gray-400">
          Viewing academic year
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {sorted.map((year) => (
          <DropdownMenuItem
            key={year._id}
            onClick={() => setSelectedYearId(year._id)}
            className="flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              {year.title}
              {year.isDefault && (
                <Badge variant="default" className="bg-blue-600 text-[10px] text-white">
                  Current
                </Badge>
              )}
            </span>
            {selectedYear?._id === year._id && <Check className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
