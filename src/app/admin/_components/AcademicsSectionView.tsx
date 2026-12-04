"use client";

import { useCallback, useState } from "react";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAcademicYearContext } from "@/hooks/useAcademicYearContext";
import { AcademicsTermGridView } from "./AcademicsTermGridView";
import { BatchManagementView } from "./BatchManagementView";

/**
 * The Academics nav section. Defaults to the term grid — every level with
 * the batch currently sitting in it, for the year and term selected in the
 * top bar, which is what most visits here are for ("who's in BIT Year 2 this
 * year"). Batches — the admission cohorts moving through those levels — are
 * managed through the tool below: reachable, but not the first thing shown.
 *
 * Academic years, terms and course levels are managed in Settings, and a
 * level's subjects and syllabus are reached by opening the level — none of
 * that is duplicated here.
 */
export function AcademicsSectionView() {
  const [mode, setMode] = useState<"browse" | "manage">("browse");
  const { selectedYear, selectedTerm, terms } = useAcademicYearContext();

  const toggleMode = useCallback(
    () => setMode((current) => (current === "browse" ? "manage" : "browse")),
    [],
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Academics</h2>
          {mode === "browse" && selectedYear && (
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              {selectedYear.title}
              {terms.length > 1 && selectedTerm ? ` · ${selectedTerm.name}` : ""} — each level and
              the batch sitting in it.
            </p>
          )}
        </div>
        <Button variant="outline" size="sm" className="shrink-0 gap-1.5" onClick={toggleMode}>
          <Settings2 className="h-4 w-4" />
          {mode === "browse" ? "Manage batches" : "Back to levels"}
        </Button>
      </div>

      {mode === "browse" ? <AcademicsTermGridView /> : <BatchManagementView />}
    </div>
  );
}
