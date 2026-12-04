"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, CornerDownLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePermission } from "@/hooks/usePermission";
import { useFeatures } from "@/hooks/useFeatures";
import { menuItems, navSectionLabels, itemSectionMap } from "./navConfig";

interface SearchResult {
  label: string;
  href: string;
  group: string;
}

export function AdminSearchDialog() {
  const router = useRouter();
  const { hasAny } = usePermission();
  const { has: hasFeature } = useFeatures();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  // Search is currently limited to jumping to admin sections/pages rather
  // than looking up live student/teacher/class records.
  const allResults = useMemo<SearchResult[]>(() => {
    const results: SearchResult[] = [];
    for (const item of menuItems) {
      if (!hasFeature(item.featureKey)) continue;
      if (item.permissions.length > 0 && !hasAny(item.permissions)) continue;
      const group = navSectionLabels[itemSectionMap[item.id]];
      results.push({ label: item.label, href: item.href, group });
      for (const child of item.children ?? []) {
        if (child.featureKey && !hasFeature(child.featureKey)) continue;
        results.push({ label: `${item.label} — ${child.label}`, href: child.href, group });
      }
    }
    return results;
  }, [hasAny, hasFeature]);

  const filteredResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return allResults.slice(0, 8);
    return allResults.filter((result) => result.label.toLowerCase().includes(trimmed));
  }, [allResults, query]);

  const handleSelect = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full max-w-md items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500 transition-colors hover:border-gray-300 hover:bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400 dark:hover:border-gray-600"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="flex-1 text-left">Search students, teachers, classes, etc...</span>
        <kbd className="hidden shrink-0 rounded border border-gray-300 bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-500 sm:inline dark:border-gray-600 dark:bg-gray-800 dark:text-gray-400">
          ⌘K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-lg">
          <DialogHeader className="sr-only">
            <DialogTitle>Search</DialogTitle>
          </DialogHeader>
          <div className="flex items-center gap-2 border-b px-4 py-3 dark:border-gray-700">
            <Search className="h-4 w-4 shrink-0 text-gray-400" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Jump to a section..."
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </div>
          <div className="max-h-80 overflow-y-auto p-2">
            {filteredResults.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                No matching sections found.
              </p>
            ) : (
              filteredResults.map((result) => (
                <button
                  key={result.href + result.label}
                  type="button"
                  onClick={() => handleSelect(result.href)}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  <span>
                    <span className="text-gray-400 dark:text-gray-500">{result.group} · </span>
                    {result.label}
                  </span>
                  <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-gray-300 dark:text-gray-600" />
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
