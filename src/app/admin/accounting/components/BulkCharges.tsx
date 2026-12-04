"use client";

import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Users,
  Receipt,
  CheckCircle2,
  Loader2,
  AlertCircle,
  RefreshCw,
  Award,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

import { Input } from "@/components/ui/input";
import { DualDateInput } from "@/components/DualDateInput";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  accountingApi,
  type BulkChargeLineInput,
  type BulkChargePreviewRow,
  type BulkChargeScope,
  type DiscountType,
} from "@/service/accounting/api";
import { useScholarshipAccess } from "@/hooks/useScholarships";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import { useBatches } from "@/hooks/useBatch";
import { useClasses } from "@/hooks/useClass";
import { useFeeHeadOptions } from "@/hooks/useFeeHeads";

function fmt(n: number) {
  return `Rs ${Math.round(n).toLocaleString("en-IN")}`;
}

type ChargeLineForm = Omit<BulkChargeLineInput, "discount"> & {
  uid: string;
  discountType: DiscountType;
  discountValue: number;
};

const newLine = (preset?: Partial<BulkChargeLineInput>): ChargeLineForm => ({
  uid: Math.random().toString(36).slice(2, 9),
  headKey: preset?.headKey ?? "exam",
  label: preset?.label ?? "",
  amount: preset?.amount ?? 0,
  discountType: "PERCENTAGE",
  discountValue: 0,
});

/** Same rule the server applies: a percentage of the line, or a flat amount, capped at the line. */
const lineDiscount = (line: ChargeLineForm) => {
  const amount = Number(line.amount) || 0;
  const value = Number(line.discountValue) || 0;
  if (value <= 0) return 0;
  const raw = line.discountType === "PERCENTAGE" ? (amount * Math.min(value, 100)) / 100 : value;
  return Math.round(Math.min(raw, amount) * 100) / 100;
};

export function BulkCharges() {
  const queryClient = useQueryClient();
  const { options: catalogHeads } = useFeeHeadOptions();
  // Admission fees are charged at admission, not in bulk.
  const headOptions = useMemo(() => catalogHeads.filter((h) => h.key !== "admission"), [catalogHeads]);

  // Live filter state — changes freely as user browses dropdowns.
  const [academicYear, setAcademicYear] = useState<string>("");
  const [batchId, setBatchId] = useState<string>("");
  const [classId, setClassId] = useState<string>("");
  const [sectionId, setSectionId] = useState<string>("");

  // Committed scope — only updated when user clicks "Load Students".
  // The preview query is keyed off this, not the live state, so it never
  // fires mid-selection.
  const [appliedScope, setAppliedScope] = useState<BulkChargeScope | null>(null);

  const [lines, setLines] = useState<ChargeLineForm[]>([
    newLine({ headKey: "exam", label: "First Terminal Examination Fee" }),
  ]);
  const [chargeDate, setChargeDate] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  // One-time scholarship for the ticked students.
  const { canManage: canAwardScholarship } = useScholarshipAccess();
  const [scholarshipOn, setScholarshipOn] = useState(false);
  const [scholarshipIds, setScholarshipIds] = useState<Set<string>>(() => new Set());
  const [scholarshipReason, setScholarshipReason] = useState("");

  const { data: yearsData } = useAcademicYears();
  const academicYears = (yearsData?.data ?? []) as {
    _id: string;
    title: string;
  }[];

  const { data: batchesData } = useBatches({ isActive: true });
  const batches = (batchesData?.batches ?? []).filter((batch) =>
    academicYear ? batch.academicYear === academicYear : true
  );

  const { data: classesData } = useClasses({
    batchId: batchId || undefined,
    isActive: true,
  });
  const allClasses = (classesData?.classes ?? []) as {
    _id: string;
    name: string;
    grade: string;
    parentClass?: { _id: string; name: string } | string | null;
  }[];

  const classes = allClasses.filter((c) => !c.parentClass);
  const sections = allClasses.filter((c) => {
    const pid =
      c.parentClass && typeof c.parentClass === "object"
        ? c.parentClass._id
        : (c.parentClass as string | null | undefined);
    return pid === classId;
  });

  // Whether the live selection has enough specificity to load students.
  const canLoad = Boolean(classId || batchId);

  // Whether the live selection differs from what was last loaded.
  const scopeDirty = useMemo(() => {
    if (!appliedScope) return false;
    return (
      (classId || undefined) !== appliedScope.classId ||
      (sectionId || undefined) !== appliedScope.sectionId ||
      (batchId || undefined) !== appliedScope.batchId ||
      (academicYear || undefined) !== appliedScope.academicYear
    );
  }, [appliedScope, academicYear, batchId, classId, sectionId]);

  const applyScope = () => {
    const scope: BulkChargeScope = {
      classId: classId || undefined,
      sectionId: sectionId || undefined,
      batchId: batchId || undefined,
      academicYear: academicYear || undefined,
    };
    setAppliedScope(scope);
    setScholarshipIds(new Set());
  };

  const {
    data: preview,
    isFetching: previewLoading,
    error: previewError,
  } = useQuery({
    queryKey: [
      "accounting",
      "bulk-charge-preview",
      appliedScope?.academicYear ?? "",
      appliedScope?.batchId ?? "",
      appliedScope?.classId ?? "",
      appliedScope?.sectionId ?? "",
    ],
    enabled: appliedScope !== null,
    staleTime: 30_000,
    queryFn: async () => {
      return accountingApi.previewBulkCharge(appliedScope!);
    },
  });

  if (previewError) {
    console.error("[BulkCharges] Preview error:", previewError);
  }

  const rows: BulkChargePreviewRow[] = useMemo(() => preview?.admissions ?? [], [preview]);
  const previewTotal = preview?.total ?? 0;

  const totalPerStudent = lines.reduce(
    (sum, line) => sum + (Number(line.amount) || 0),
    0
  );
  const grandTotal = totalPerStudent * rows.length;

  const scholarshipPerStudent = useMemo(
    () => lines.reduce((sum, line) => sum + lineDiscount(line), 0),
    [lines],
  );
  const scholarshipActive = scholarshipOn && canAwardScholarship;
  const awardedCount = scholarshipActive ? scholarshipIds.size : 0;
  const scholarshipTotal = scholarshipPerStudent * awardedCount;
  const scholarshipIncomplete =
    scholarshipActive && (awardedCount === 0 || scholarshipPerStudent <= 0);

  const toggleStudent = useCallback((studentId: string, checked: boolean) => {
    setScholarshipIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(studentId);
      else next.delete(studentId);
      return next;
    });
  }, []);

  const toggleAll = useCallback(
    (checked: boolean) =>
      setScholarshipIds(
        checked
          ? new Set(rows.map((r) => r.student?.id).filter((id): id is string => Boolean(id)))
          : new Set(),
      ),
    [rows],
  );

  const validLines = lines.every(
    (l) => l.label.trim().length > 0 && Number(l.amount) > 0
  );

  const { mutate: postCharge, isPending: posting } = useMutation({
    mutationFn: () => {
      if (!appliedScope) throw new Error("Load students first using the Load Students button");
      if (rows.length === 0) throw new Error("No students matched the scope");
      if (!validLines)
        throw new Error("Each charge line needs a label and an amount > 0");
      if (scholarshipIncomplete)
        throw new Error("Tick the scholarship students and enter a discount on at least one line");

      return accountingApi.createBulkCharge({
        scope: appliedScope,
        charges: lines.map((l) => ({
          headKey: l.headKey,
          label: l.label.trim(),
          amount: Number(l.amount),
          ...(scholarshipActive &&
            Number(l.discountValue) > 0 && {
              discount: { type: l.discountType, value: Number(l.discountValue) },
            }),
        })),
        chargeDate: chargeDate || undefined,
        notes: notes.trim() || undefined,
        ...(scholarshipActive && {
          scholarship: {
            studentIds: [...scholarshipIds],
            reason: scholarshipReason.trim() || undefined,
          },
        }),
      });
    },
    onSuccess: (response) => {
      toast.success(
        `Posted ${response?.admissionsCharged ?? 0} students · ${fmt(
          response?.totalAmount ?? 0
        )} total` +
          (response?.scholarshipStudents
            ? ` · ${fmt(response.totalScholarship)} scholarship to ${response.scholarshipStudents}`
            : "") +
          (response?.yearCreditApplied
            ? ` · ${fmt(response.yearCreditApplied)} year credit applied`
            : "")
      );
      queryClient.invalidateQueries({
        queryKey: ["accounting", "bulk-charge-preview"],
      });
      queryClient.invalidateQueries({ queryKey: ["accounting", "students"] });
      queryClient.invalidateQueries({
        queryKey: ["accounting", "student-account"],
      });
      if (response?.yearCreditApplied) {
        queryClient.invalidateQueries({ queryKey: ["accounting", "student-scholarships"] });
      }
      setLines([newLine()]);
      setNotes("");
      setChargeDate("");
      setScholarshipIds(new Set());
      setScholarshipReason("");
      setScholarshipOn(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addLine = () => setLines((p) => [...p, newLine()]);
  const removeLine = (uid: string) =>
    setLines((p) => (p.length === 1 ? p : p.filter((l) => l.uid !== uid)));
  const updateLine = (uid: string, patch: Partial<ChargeLineForm>) =>
    setLines((p) =>
      p.map((l) => (l.uid === uid ? { ...l, ...patch } : l))
    );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      <div className="lg:col-span-3 space-y-5">
        {/* Scope */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-gray-800">
              1. Pick the students
            </h3>
            <span className="ml-auto text-[11px] text-gray-400">
              Filters narrow down active admissions
            </span>
          </div>
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-gray-700">
                Academic Year
              </Label>
              <Select
                value={academicYear || "__none"}
                onValueChange={(v) => {
                  setAcademicYear(v === "__none" ? "" : v);
                  setBatchId("");
                  setClassId("");
                  setSectionId("");
                }}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Any year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Any year</SelectItem>
                  {academicYears.map((y) => (
                    <SelectItem key={y._id} value={y.title}>
                      {y.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-gray-700">Batch</Label>
              <Select
                value={batchId || "__none"}
                onValueChange={(v) => {
                  setBatchId(v === "__none" ? "" : v);
                  setClassId("");
                  setSectionId("");
                }}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Any batch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Any batch</SelectItem>
                  {batches.map((b) => (
                    <SelectItem key={b._id} value={b._id}>
                      {b.name} · {b.academicYear}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-gray-700">Class</Label>
              <Select
                value={classId || "__none"}
                onValueChange={(v) => {
                  setClassId(v === "__none" ? "" : v);
                  setSectionId("");
                }}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Any class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Any class</SelectItem>
                  {classes.map((c) => (
                    <SelectItem key={c._id} value={c._id}>
                      {c.name}
                      {c.grade ? ` · Grade ${c.grade}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-gray-700">
                Section
              </Label>
              <Select
                value={sectionId || "__none"}
                onValueChange={(v) => setSectionId(v === "__none" ? "" : v)}
                disabled={!classId || sections.length === 0}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue
                    placeholder={
                      sections.length === 0 ? "No sections" : "Any section"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Any section</SelectItem>
                  {sections.map((s) => (
                    <SelectItem key={s._id} value={s._id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Load Students — explicit trigger, prevents any auto-fire */}
          <div className="px-4 pb-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canLoad || previewLoading}
              onClick={applyScope}
              className={`w-full h-9 text-sm gap-2 ${
                scopeDirty
                  ? "border-amber-400 text-amber-700 hover:bg-amber-50"
                  : canLoad
                  ? "border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                  : ""
              }`}
            >
              {previewLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Loading students…
                </>
              ) : scopeDirty ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reload students (scope changed)
                </>
              ) : (
                <>
                  <Users className="w-3.5 h-3.5" />
                  {appliedScope ? "Reload students" : "Load students"}
                </>
              )}
            </Button>
            {!canLoad && (
              <p className="text-[11px] text-gray-400 text-center mt-1.5">
                Select a class or batch first
              </p>
            )}
          </div>
        </div>

        {/* Charges */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-gray-800">
              2. Define the charges
            </h3>
            <span className="ml-auto text-[11px] text-gray-400">
              Same amount applied to every matched student
            </span>
          </div>
          <div className="p-4 space-y-2.5">
            {lines.map((line, idx) => (
              <div
                key={line.uid}
                className="grid grid-cols-12 gap-2 items-end"
              >
                <div className="col-span-3 space-y-1">
                  {idx === 0 && (
                    <Label className="text-[11px] font-medium text-gray-500">
                      Fee head
                    </Label>
                  )}
                  <Select
                    value={line.headKey}
                    onValueChange={(v) =>
                      updateLine(line.uid, { headKey: v })
                    }
                  >
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {headOptions.map((opt) => (
                        <SelectItem key={opt.key} value={opt.key}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-6 space-y-1">
                  {idx === 0 && (
                    <Label className="text-[11px] font-medium text-gray-500">
                      Description
                    </Label>
                  )}
                  <Input
                    className="h-9 text-sm"
                    placeholder="e.g. First Terminal Examination Fee"
                    value={line.label}
                    onChange={(e) =>
                      updateLine(line.uid, { label: e.target.value })
                    }
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  {idx === 0 && (
                    <Label className="text-[11px] font-medium text-gray-500">
                      Amount
                    </Label>
                  )}
                  <Input
                    type="number"
                    min={0}
                    className="h-9 text-sm text-right"
                    placeholder="0"
                    value={line.amount === 0 ? "" : line.amount}
                    onChange={(e) =>
                      updateLine(line.uid, {
                        amount: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div className="col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeLine(line.uid)}
                    disabled={lines.length === 1}
                    className="text-gray-400 hover:text-red-500 disabled:opacity-30 disabled:cursor-not-allowed p-1.5 rounded-md hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={addLine}
              className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 mt-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add another line
            </button>
          </div>

          <div className="px-4 pb-4 border-t border-gray-50 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-gray-700">
                Charge date (optional)
              </Label>
              <DualDateInput
                inputClassName="h-9 text-sm"
                value={chargeDate}
                onChange={setChargeDate}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-gray-700">
                Notes (optional)
              </Label>
              <Textarea
                className="text-sm min-h-[36px]"
                rows={1}
                placeholder="e.g. Due by Baishakh 20"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          {canAwardScholarship && (
            <div className="px-4 pb-4 border-t border-gray-50 pt-3 space-y-3">
              <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                <Checkbox
                  checked={scholarshipOn}
                  onCheckedChange={(v) => setScholarshipOn(v === true)}
                />
                <Award className="w-3.5 h-3.5 text-amber-600" />
                Give a one-time scholarship on these charges to selected students
              </label>
              {scholarshipOn && (
                <>
                  {lines.map((line) => (
                    <div key={line.uid} className="grid grid-cols-12 gap-2 items-center">
                      <span className="col-span-6 text-xs text-gray-600 truncate">
                        {line.label.trim() || "Untitled line"} · {fmt(Number(line.amount) || 0)}
                      </span>
                      <div className="col-span-3">
                        <Select
                          value={line.discountType}
                          onValueChange={(v) =>
                            updateLine(line.uid, { discountType: v as DiscountType })
                          }
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PERCENTAGE">Percent (%)</SelectItem>
                            <SelectItem value="FLAT_AMOUNT">Amount (Rs)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Input
                        type="number"
                        min={0}
                        max={line.discountType === "PERCENTAGE" ? 100 : undefined}
                        className="col-span-3 h-8 text-xs text-right"
                        placeholder="0"
                        value={line.discountValue === 0 ? "" : line.discountValue}
                        onChange={(e) =>
                          updateLine(line.uid, { discountValue: Number(e.target.value) || 0 })
                        }
                      />
                    </div>
                  ))}
                  <Input
                    className="h-8 text-xs"
                    placeholder="Reason (optional), e.g. Need-based waiver"
                    value={scholarshipReason}
                    onChange={(e) => setScholarshipReason(e.target.value)}
                  />
                  <p className="text-[11px] text-gray-500">
                    {fmt(scholarshipPerStudent)} off per student. Tick the students in the
                    list on the right ({scholarshipIds.size} selected).
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Submit action */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-4">
          {!appliedScope ? (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2.5">
              Select a class or batch in step 1, then click Load Students.
            </p>
          ) : scopeDirty ? (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2.5">
              Scope changed — click Reload Students to refresh before posting.
            </p>
          ) : previewLoading ? (
            <Button disabled className="w-full h-10">
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              Loading matched students…
            </Button>
          ) : rows.length === 0 ? (
            <p className="text-xs text-gray-500 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2.5">
              No active admissions match the selected scope.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-500 px-1">
                <span>
                  {rows.length} student{rows.length !== 1 ? "s" : ""} · {fmt(totalPerStudent)} each
                </span>
                <span className="font-semibold text-emerald-700">{fmt(grandTotal)} total</span>
              </div>
              <Button
                onClick={() => postCharge()}
                disabled={posting || !validLines || totalPerStudent <= 0 || scholarshipIncomplete}
                className="w-full bg-emerald-600 hover:bg-emerald-700 h-10"
              >
                {posting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Posting…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Post charges to {rows.length} students
                  </>
                )}
              </Button>
              {!validLines && (
                <p className="text-[11px] text-center text-red-500">
                  Each charge line needs a description and an amount &gt; 0.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right column: preview */}
      <div className="lg:col-span-2 space-y-4">
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm sticky top-4">
          <div className="px-4 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-800">
              3. Review & post
            </h3>
            <p className="text-[11px] text-gray-400 mt-0.5">
              GL entries are posted automatically
            </p>
          </div>
          <div className="p-4 space-y-3">
            {!appliedScope ? (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-100 text-xs text-amber-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Pick a class or batch, then click Load Students to preview.
                </span>
              </div>
            ) : scopeDirty ? (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-100 text-xs text-amber-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Scope changed — reload students before posting.</span>
              </div>
            ) : previewLoading ? (
              <div className="flex items-center gap-2 text-xs text-gray-500 py-4 justify-center">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading matched students...
              </div>
            ) : previewTotal === 0 ? (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-gray-50 border border-gray-100 text-xs text-gray-600">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>No active admissions match this scope.</span>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Students</span>
                  <span className="font-semibold text-gray-900">
                    {previewTotal}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Per student</span>
                  <span className="font-mono text-gray-900">
                    {fmt(totalPerStudent)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm border-t border-gray-100 pt-2">
                  <span className="font-medium text-gray-800">Grand total</span>
                  <span className="font-mono font-bold text-emerald-700">
                    {fmt(grandTotal)}
                  </span>
                </div>
                {scholarshipActive && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-amber-700">
                      Scholarship ({awardedCount} student{awardedCount !== 1 ? "s" : ""})
                    </span>
                    <span className="font-mono text-amber-700">− {fmt(scholarshipTotal)}</span>
                  </div>
                )}

                <div className="max-h-56 overflow-y-auto border border-gray-100 rounded-lg mt-2">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        {scholarshipActive && (
                          <th className="px-2 py-1.5 w-6">
                            <Checkbox
                              aria-label="Give the scholarship to every student"
                              checked={rows.length > 0 && scholarshipIds.size === rows.length}
                              onCheckedChange={(v) => toggleAll(v === true)}
                            />
                          </th>
                        )}
                        <th className="px-3 py-1.5 text-left font-medium text-gray-500">
                          Student
                        </th>
                        <th className="px-3 py-1.5 text-left font-medium text-gray-500">
                          Class
                        </th>
                        <th className="px-3 py-1.5 text-right font-medium text-gray-500">
                          Balance
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr
                          key={r.admissionId}
                          className="border-t border-gray-50"
                        >
                          {scholarshipActive && (
                            <td className="px-2 py-1.5">
                              {r.student?.id && (
                                <Checkbox
                                  aria-label={`Give the scholarship to ${r.student.fullname}`}
                                  checked={scholarshipIds.has(r.student.id)}
                                  onCheckedChange={(v) => toggleStudent(r.student!.id, v === true)}
                                />
                              )}
                            </td>
                          )}
                          <td className="px-3 py-1.5">
                            <p className="text-gray-800">
                              {r.student?.fullname ?? "—"}
                            </p>
                            <p className="text-[10px] text-gray-400 font-mono">
                              {r.admissionNo}
                            </p>
                          </td>
                          <td className="px-3 py-1.5 text-gray-600">
                            {r.className ?? "—"}
                            {r.sectionName ? ` · ${r.sectionName}` : ""}
                          </td>
                          <td
                            className={`px-3 py-1.5 text-right font-mono ${
                              r.currentBalance > 0
                                ? "text-red-600"
                                : "text-gray-500"
                            }`}
                          >
                            {fmt(r.currentBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <Button
                  onClick={() => postCharge()}
                  disabled={
                    posting ||
                    !validLines ||
                    totalPerStudent <= 0 ||
                    rows.length === 0 ||
                    scholarshipIncomplete
                  }
                  className="w-full bg-emerald-600 hover:bg-emerald-700 h-10"
                >
                  {posting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Posting...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Post charges to {rows.length} students
                    </>
                  )}
                </Button>
                <p className="text-[10px] text-gray-400 text-center">
                  This creates ledger entries and balanced GL journal vouchers
                  for each student.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
