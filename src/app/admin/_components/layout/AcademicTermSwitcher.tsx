"use client";

import { CalendarRange, Check, ChevronDown } from "lucide-react";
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

/**
 * Sits beside the year switcher. A year with a single term ("Full Year",
 * which is every annual school) has nothing to choose, so this renders
 * nothing rather than a one-option dropdown.
 */
export function AcademicTermSwitcher() {
  const { terms, isLoadingTerms, selectedTerm, setSelectedTermId } = useAcademicYearContext();

  if (isLoadingTerms || terms.length < 2) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition-colors hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-700"
        >
          <CalendarRange className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span
            key={selectedTerm?.id}
            className="hidden font-medium text-gray-900 duration-150 animate-in fade-in slide-in-from-bottom-1 sm:inline dark:text-white"
          >
            {selectedTerm?.name ?? "Select term"}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel className="text-xs font-normal text-gray-500 dark:text-gray-400">
          Viewing term
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {terms.map((term) => (
          <DropdownMenuItem
            key={term.id}
            onClick={() => setSelectedTermId(term.id)}
            className="flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              {term.name}
              {term.status === "active" && (
                <Badge variant="default" className="bg-emerald-600 text-[10px] text-white">
                  Running
                </Badge>
              )}
            </span>
            {selectedTerm?.id === term.id && <Check className="h-4 w-4 text-emerald-600" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
