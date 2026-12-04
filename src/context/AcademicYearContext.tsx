"use client";
import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import { AcademicTerm, useAcademicTerms } from "@/hooks/useAcademicTerms";

interface AcademicYear {
  _id: string;
  title: string;
  status: string;
  isDefault: boolean;
}

interface AcademicYearContextType {
  academicYears: AcademicYear[];
  isLoading: boolean;
  selectedYear: AcademicYear | null;
  currentYear: AcademicYear | null;
  isViewingCurrent: boolean;
  setSelectedYearId: (id: string) => void;
  /** Terms of the selected year, generated with the year itself. */
  terms: AcademicTerm[];
  isLoadingTerms: boolean;
  selectedTerm: AcademicTerm | null;
  setSelectedTermId: (id: string) => void;
}

const STORAGE_KEY = "selectedAcademicYearId";

export const AcademicYearContext = createContext<AcademicYearContextType | undefined>(
  undefined
);

export const AcademicYearProvider = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  // Only the admin console has any use for this — teacher/guardian/student
  // portals under (noauth) and the platform console don't manage batches
  // or classes, so skip the fetch there entirely.
  const isAdminConsole = pathname?.startsWith("/admin");

  const { data, isLoading } = useAcademicYears(undefined, { enabled: !!isAdminConsole });
  const academicYears: AcademicYear[] = useMemo(() => data?.data ?? [], [data]);

  const [selectedYearId, setSelectedYearIdState] = useState<string | null>(null);
  const [selectedTermId, setSelectedTermIdState] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setSelectedYearIdState(saved);
  }, []);

  const currentYear = useMemo(
    () => academicYears.find((y) => y.isDefault) ?? null,
    [academicYears],
  );

  // First load with nothing saved yet (or the saved id no longer exists,
  // e.g. it was deleted) falls back to the school's current year.
  const selectedYear = useMemo(
    () => academicYears.find((y) => y._id === selectedYearId) ?? currentYear,
    [academicYears, selectedYearId, currentYear],
  );

  const { data: terms = [], isLoading: isLoadingTerms } = useAcademicTerms(
    isAdminConsole ? selectedYear?._id ?? null : null,
  );

  // A term id only means anything within its own year, so a year switch
  // re-derives it rather than carrying a stale one across. Prefers the term
  // actually running; for an annual year that is its single "Full Year".
  const selectedTerm = useMemo(() => {
    if (terms.length === 0) return null;
    const chosen = terms.find((term) => term.id === selectedTermId);
    if (chosen) return chosen;
    return terms.find((term) => term.status === "active") ?? terms[0];
  }, [terms, selectedTermId]);

  const setSelectedYearId = useCallback((id: string) => {
    setSelectedYearIdState(id);
    setSelectedTermIdState(null);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Private window / blocked storage — selection still works for this
      // tab via state, it just won't persist across reloads.
    }
  }, []);

  const setSelectedTermId = useCallback((id: string) => setSelectedTermIdState(id), []);

  const value = useMemo(
    () => ({
      academicYears,
      isLoading,
      selectedYear,
      currentYear,
      isViewingCurrent: !!selectedYear && !!currentYear && selectedYear._id === currentYear._id,
      setSelectedYearId,
      terms,
      isLoadingTerms,
      selectedTerm,
      setSelectedTermId,
    }),
    [
      academicYears,
      isLoading,
      selectedYear,
      currentYear,
      setSelectedYearId,
      terms,
      isLoadingTerms,
      selectedTerm,
      setSelectedTermId,
    ],
  );

  return (
    <AcademicYearContext.Provider value={value}>{children}</AcademicYearContext.Provider>
  );
};
