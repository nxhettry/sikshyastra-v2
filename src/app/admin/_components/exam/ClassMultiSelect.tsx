"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { formatClassLabel } from "@/lib/class-label";
import type { ClassSection } from "./types";

type Props = {
  label: string;
  options: ClassSection[];
  selectedIds: string[];
  onChange: (next: string[]) => void;
};

function ClassMultiSelectInner({ label, options, selectedIds, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  // Debounced filter — keeps render cheap for schools with hundreds of sections.
  const [debouncedQuery, setDebouncedQuery] = useState("");
  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedQuery(query), 90);
    return () => window.clearTimeout(handle);
  }, [query]);

  const filtered = useMemo(() => {
    const term = debouncedQuery.trim().toLowerCase();
    if (!term) return options;
    return options.filter((option) =>
      `${option.className} ${option.sectionName}`.toLowerCase().includes(term),
    );
  }, [options, debouncedQuery]);

  const allSelected = selectedIds.length === options.length && options.length > 0;

  const toggleAll = useCallback(() => {
    onChange(allSelected ? [] : options.map((option) => option.id));
  }, [allSelected, onChange, options]);

  const toggleOption = useCallback(
    (optionId: string) => {
      const checked = selectedIds.includes(optionId);
      onChange(
        checked ? selectedIds.filter((id) => id !== optionId) : [...selectedIds, optionId],
      );
    },
    [onChange, selectedIds],
  );

  const handleKey = useCallback((event: KeyboardEvent<HTMLElement>, action: () => void) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    action();
  }, []);

  useEffect(() => {
    if (!open) return;
    const handler = (event: MouseEvent) => {
      if (!wrapperRef.current) return;
      if (!wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className="space-y-2" ref={wrapperRef}>
      <Label>{label}</Label>
      <div className="relative">
        <Button
          variant="outline"
          type="button"
          className="w-full justify-between"
          onClick={() => setOpen((prev) => !prev)}
        >
          <span>
            {selectedIds.length === 0
              ? "Select classes & sections"
              : `${selectedIds.length} selected`}
          </span>
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </Button>
        {open && (
          <Card className="absolute z-30 mt-2 w-full space-y-3 p-3 shadow-lg">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search class or section..."
                className="h-9 pl-9"
                spellCheck={false}
                autoComplete="off"
              />
            </div>
            <div className="flex items-center justify-between">
              <div
                role="button"
                tabIndex={0}
                onClick={toggleAll}
                onKeyDown={(event) => handleKey(event, toggleAll)}
                className="flex items-center gap-2 text-sm text-gray-600 transition-colors hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
              >
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={toggleAll}
                  onClick={(event) => event.stopPropagation()}
                />
                Select all
              </div>
              <Button variant="ghost" size="sm" type="button" onClick={() => onChange([])}>
                Clear
              </Button>
            </div>
            <div className="max-h-56 space-y-2 overflow-auto pr-1">
              {filtered.map((option) => {
                const checked = selectedIds.includes(option.id);
                return (
                  <div
                    key={option.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleOption(option.id)}
                    onKeyDown={(event) => handleKey(event, () => toggleOption(option.id))}
                    className={cn(
                      "flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-sm transition-colors",
                      checked
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/40 dark:text-indigo-200"
                        : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800",
                    )}
                  >
                    <div>
                      <p className="font-medium">{formatClassLabel(option.className, option.sectionName)}</p>
                      {formatClassLabel(option.className, option.sectionName) !== option.className.trim() && (
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Section {option.sectionName}
                        </p>
                      )}
                    </div>
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleOption(option.id)}
                      onClick={(event) => event.stopPropagation()}
                    />
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <p className="text-xs text-gray-500">No matching classes.</p>
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

export const ClassMultiSelect = memo(ClassMultiSelectInner);
