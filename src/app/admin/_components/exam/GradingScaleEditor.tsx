"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { accountingApi } from "@/service/accounting/api";
import type { SchoolProfileInput } from "@/service/accounting/schema";
import {
  GRADE_SCALE,
  type GradingBand,
} from "./constants";

type Row = { id: string; min: string; grade: string; gpa: string };

const toRow = (band: GradingBand, idx: number): Row => ({
  id: `r-${idx}-${Math.random().toString(16).slice(2, 8)}`,
  min: String(band.min),
  grade: band.grade,
  gpa: String(band.gpa),
});

const defaultRows = (): Row[] => GRADE_SCALE.map(toRow);

export function GradingScaleEditor() {
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useQuery({
    queryKey: ["school-profile", "grading-scale-editor"],
    queryFn: () => accountingApi.getSchoolProfile(),
    refetchOnWindowFocus: false,
  });

  const initialRows = useMemo<Row[]>(() => {
    const custom = (profile as { gradingScale?: GradingBand[] } | undefined)
      ?.gradingScale;
    if (Array.isArray(custom) && custom.length > 0) {
      return [...custom]
        .sort((a, b) => b.min - a.min)
        .map(toRow);
    }
    return defaultRows();
  }, [profile]);

  const [rows, setRows] = useState<Row[]>(defaultRows);
  const [touched, setTouched] = useState(false);

  // Seed local state once the fetched profile arrives.
  useEffect(() => {
    if (!touched && profile !== undefined) {
      setRows(initialRows);
    }
  }, [initialRows, profile, touched]);

  const updateRow = (id: string, patch: Partial<Row>) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    );
    setTouched(true);
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: `r-${Date.now()}`, min: "0", grade: "", gpa: "0" },
    ]);
    setTouched(true);
  };

  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
    setTouched(true);
  };

  const resetToDefaults = () => {
    setRows(defaultRows());
    setTouched(true);
  };

  const { errors, parsed } = useMemo(() => {
    const errs: Record<string, string> = {};
    const bands: GradingBand[] = [];
    rows.forEach((r) => {
      const min = Number(r.min);
      const gpa = Number(r.gpa);
      if (r.min === "" || Number.isNaN(min) || min < 0 || min > 100) {
        errs[r.id] = "min must be 0–100";
        return;
      }
      if (!r.grade.trim()) {
        errs[r.id] = "grade is required";
        return;
      }
      if (r.gpa === "" || Number.isNaN(gpa) || gpa < 0 || gpa > 10) {
        errs[r.id] = "gpa must be 0–10";
        return;
      }
      bands.push({ min, grade: r.grade.trim(), gpa });
    });
    if (rows.length === 0) errs.__form = "Add at least one band.";
    // Sorted desc so the lowest threshold (e.g. 0) is the last band.
    bands.sort((a, b) => b.min - a.min);
    if (bands.length > 0 && bands[bands.length - 1].min !== 0) {
      errs.__form =
        (errs.__form ? errs.__form + " " : "") +
        "The lowest band's min should be 0 to cover failing scores.";
    }
    const dupes = new Set<number>();
    const mins = new Set<number>();
    bands.forEach((b) => {
      if (mins.has(b.min)) dupes.add(b.min);
      mins.add(b.min);
    });
    if (dupes.size > 0) {
      errs.__form =
        (errs.__form ? errs.__form + " " : "") +
        `Duplicate min values: ${Array.from(dupes).join(", ")}.`;
    }
    return { errors: errs, parsed: bands };
  }, [rows]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!profile) throw new Error("Profile not loaded");
      const payload: SchoolProfileInput = {
        schoolName: profile.schoolName,
        address: profile.address || "",
        phone: profile.phone || "",
        email: profile.email || "",
        pan: profile.pan || "",
        registrationNo: profile.registrationNo || "",
        logoUrl: profile.logoUrl || "",
        receiptPrefix: profile.receiptPrefix || "RCT",
        receiptFooter: profile.receiptFooter || "",
        gradingScale: parsed,
      };
      return accountingApi.updateSchoolProfile(payload);
    },
    onSuccess: () => {
      toast.success("Grading scale saved.");
      setTouched(false);
      queryClient.invalidateQueries({ queryKey: ["school-profile"] });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to save grading scale.");
    },
  });

  const formError = errors.__form;
  const hasFieldErrors = Object.keys(errors).some((k) => k !== "__form");

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">
            Grading Scale
          </h3>
          <p className="text-xs text-gray-500">
            Marks entry and report cards convert percentages into grades using
            these bands. The lowest band&apos;s minimum should be 0 to cover
            failing scores.
          </p>
        </div>
        <Badge variant="outline" className="text-[10px]">
          {rows.length} band{rows.length === 1 ? "" : "s"}
        </Badge>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading current scale…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 text-xs font-medium text-gray-500 sm:grid-cols-[120px_120px_120px_36px]">
            <span>Min %</span>
            <span>Grade</span>
            <span>GPA</span>
            <span />
          </div>
          <div className="space-y-2">
            {rows
              .slice()
              .sort((a, b) => Number(b.min) - Number(a.min))
              .map((row) => {
                const err = errors[row.id];
                return (
                  <div
                    key={row.id}
                    className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 sm:grid-cols-[120px_120px_120px_36px]"
                  >
                    <Input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      value={row.min}
                      onChange={(e) =>
                        updateRow(row.id, { min: e.target.value })
                      }
                      placeholder="0–100"
                      className={err ? "border-red-500" : ""}
                    />
                    <Input
                      value={row.grade}
                      onChange={(e) =>
                        updateRow(row.id, { grade: e.target.value })
                      }
                      placeholder="A+"
                      className={err ? "border-red-500" : ""}
                    />
                    <Input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min={0}
                      max={10}
                      value={row.gpa}
                      onChange={(e) =>
                        updateRow(row.id, { gpa: e.target.value })
                      }
                      placeholder="4.0"
                      className={err ? "border-red-500" : ""}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeRow(row.id)}
                      className="text-red-600 hover:bg-red-50"
                      title="Remove band"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
          </div>

          {formError && (
            <p className="text-xs text-amber-700 dark:text-amber-300">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={addRow}>
                <Plus className="h-3.5 w-3.5" />
                Add band
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={resetToDefaults}
                title="Reset to the built-in default"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to defaults
              </Button>
            </div>
            <Label className="flex items-center gap-2 text-xs text-gray-500">
              <Button
                size="sm"
                onClick={() => saveMutation.mutate()}
                disabled={
                  !touched ||
                  saveMutation.isPending ||
                  hasFieldErrors ||
                  rows.length === 0
                }
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Grading Scale
              </Button>
            </Label>
          </div>
        </>
      )}
    </Card>
  );
}
