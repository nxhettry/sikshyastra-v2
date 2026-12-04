"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus, Edit2, Power, Loader2, X, Trash2,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { accountingApi, type FeeRuleRecord, type FeeRuleInput, type FeeHeadKey, type BillingFrequency } from "@/service/accounting/api";
import { formatClassLabel } from "@/lib/class-label";
import { useBatches } from "@/hooks/useBatch";
import { useAcademicYearContext } from "@/hooks/useAcademicYearContext";
import { YearSelect } from "@/components/YearSelect";
import { useYearOptions, type YearOption } from "@/hooks/useYearOptions";
import { useFeeHeadOptions } from "@/hooks/useFeeHeads";

// ── Types ─────────────────────────────────────────────────────────────────────

interface FeeHead {
  headKey: FeeHeadKey;
  label: string;
  defaultAmount: number;
  billingFrequency: BillingFrequency;
  chargeMonth: number; // 1–12
  isOptional: boolean;
}

const BILLING_FREQ_OPTIONS: { value: BillingFrequency; label: string }[] = [
  { value: "MONTHLY",     label: "Monthly" },
  { value: "ANNUAL",      label: "Annual" },
  { value: "SEMI_ANNUAL", label: "Semi-annual (2×/yr)" },
  { value: "QUARTERLY",   label: "Quarterly (4×/yr)" },
  { value: "ONE_TIME",    label: "One-time (admission only)" },
];

const MONTH_NAMES = [
  "", "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const freqAmountLabel = (freq: BillingFrequency): string => {
  switch (freq) {
    case "MONTHLY":     return "Amount (Rs/month)";
    case "ANNUAL":      return "Amount (Rs/year)";
    case "SEMI_ANNUAL": return "Amount per installment (Rs)";
    case "QUARTERLY":   return "Amount per quarter (Rs)";
    case "ONE_TIME":    return "Amount (Rs)";
  }
};

const freqBadge = (freq: BillingFrequency): string => {
  switch (freq) {
    case "MONTHLY":     return "Monthly";
    case "ANNUAL":      return "Annual";
    case "SEMI_ANNUAL": return "Semi-annual";
    case "QUARTERLY":   return "Quarterly";
    case "ONE_TIME":    return "One-time";
  }
};

/** Returns the calendar months when this head fires (for display). */
const chargeMonthsLabel = (freq: BillingFrequency, cm: number): string => {
  if (freq === "MONTHLY" || freq === "ONE_TIME") return "";
  const m = (offset: number) => MONTH_NAMES[((cm - 1 + offset) % 12) + 1];
  if (freq === "ANNUAL")      return `in ${m(0)}`;
  if (freq === "SEMI_ANNUAL") return `${m(0)} & ${m(6)}`;
  if (freq === "QUARTERLY")   return `${m(0)}, ${m(3)}, ${m(6)}, ${m(9)}`;
  return "";
};

interface FormState {
  classId: string;
  sectionId: string;
  batchId: string;
  academicYear: string;
  admissionFee: string;
  heads: FeeHead[];
}

const DEFAULT_FREQUENCY: Partial<Record<FeeHeadKey, BillingFrequency>> = {
  exam: "SEMI_ANNUAL",
  uniform: "ANNUAL",
  sports: "ANNUAL",
};
const REQUIRED_HEADS = new Set<FeeHeadKey>(["tuition", "exam"]);

/** A new rule starts with every active catalog head; admission is charged via the admission fee. */
const defaultHeadsFrom = (options: { key: FeeHeadKey; label: string }[]): FeeHead[] =>
  options
    .filter((o) => o.key !== "admission")
    .map((o) => ({
      headKey: o.key,
      label: o.label,
      defaultAmount: 0,
      billingFrequency: DEFAULT_FREQUENCY[o.key] ?? "MONTHLY",
      chargeMonth: 4,
      isOptional: !REQUIRED_HEADS.has(o.key),
    }));

const EMPTY_FORM: FormState = {
  classId: "", sectionId: "", batchId: "", academicYear: "", admissionFee: "", heads: [],
};

function ruleToForm(r: FeeRuleRecord): FormState {
  const cId = typeof r.classId === "string" ? r.classId : r.classId._id;
  const sId = r.sectionId ? (typeof r.sectionId === "string" ? r.sectionId : r.sectionId._id) : "";
  return {
    classId: cId,
    sectionId: sId,
    batchId: r.batchId ? (typeof r.batchId === "string" ? r.batchId : r.batchId._id) : "",
    academicYear: r.academicYear ?? "",
    admissionFee: String(r.admissionFee),
    heads: r.heads.map((h) => ({
      ...h,
      billingFrequency: h.billingFrequency ?? "MONTHLY",
      chargeMonth: h.chargeMonth ?? 4,
    })),
  };
}

// ── Slide-over form ───────────────────────────────────────────────────────────

function FeeRuleForm({
  open,
  editRule,
  onClose,
}: {
  open: boolean;
  editRule: FeeRuleRecord | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(editRule ? ruleToForm(editRule) : EMPTY_FORM);

  const set = (k: keyof FormState, v: unknown) => setForm((p) => ({ ...p, [k]: v }));
  const {
    options: headOptions,
    labelOf,
    isLoading: headsLoading,
  } = useFeeHeadOptions(form.heads.map((h) => h.headKey));
  const { selectedYear: globalSelectedYear } = useAcademicYearContext();

  useEffect(() => {
    if (!open) return;
    if (editRule) {
      setForm(ruleToForm(editRule));
      return;
    }
    setForm({
      ...EMPTY_FORM,
      academicYear: globalSelectedYear?.title || "",
      heads: defaultHeadsFrom(headOptions),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editRule, open, headsLoading]);

  // Derived from whatever Year is currently selected — works the same on a
  // fresh pick and on re-opening the form to edit an existing rule.
  const { optionsByValue } = useYearOptions({ enabled: open });
  const selectedCourseId = optionsByValue.get(form.sectionId || form.classId)?.courseId ?? null;

  // Batch stays an explicit choice — fee rules genuinely vary by admission
  // cohort — narrowed to the selected class's course and academic year.
  const { data: batchesData } = useBatches(
    { courseId: selectedCourseId || undefined, isActive: true },
    { enabled: !!selectedCourseId },
  );
  const batches = (batchesData?.batches ?? []).filter((batch) =>
    form.academicYear ? batch.academicYear === form.academicYear : true,
  );

  const handleYearSelect = (option: YearOption | null) => {
    const courseChanged = (option?.courseId ?? null) !== selectedCourseId;
    setForm((p) => ({
      ...p,
      classId: option?.classId || "",
      sectionId: option?.sectionId || "",
      ...(courseChanged ? { batchId: "" } : {}),
    }));
  };

  const addCustomHead = () =>
    set("heads", [
      ...form.heads,
      { headKey: "other" as FeeHeadKey, label: "", defaultAmount: 0, billingFrequency: "MONTHLY" as BillingFrequency, chargeMonth: 4, isOptional: true },
    ]);
  const removeHead = (i: number) => set("heads", form.heads.filter((_, j) => j !== i));
  const updateHead = (i: number, patch: Partial<FeeHead>) => {
    const copy = [...form.heads];
    copy[i] = { ...copy[i], ...patch };
    set("heads", copy);
  };

  const { mutate, isPending } = useMutation({
    mutationFn: () => {
      if (!form.academicYear) throw new Error("Please select an academic year");
      if (!form.batchId) throw new Error("Please select a batch");
      if (!form.classId) throw new Error("Please select a class");
      const payload: FeeRuleInput = {
        classId: form.classId,
        sectionId: form.sectionId || undefined,
        batchId: form.batchId || undefined,
        academicYear: form.academicYear || undefined,
        admissionFee: parseFloat(form.admissionFee) || 0,
        heads: form.heads.filter((h) => h.label).map((h) => ({
          headKey: h.headKey,
          label: h.label,
          defaultAmount: h.defaultAmount,
          billingFrequency: h.billingFrequency,
          chargeMonth: h.billingFrequency !== "MONTHLY" && h.billingFrequency !== "ONE_TIME"
            ? h.chargeMonth
            : undefined,
          isOptional: h.isOptional,
        })),
      };
      if (editRule) return accountingApi.updateFeeRule(editRule._id, payload);
      return accountingApi.createFeeRule(payload);
    },
    onSuccess: () => {
      toast.success(editRule ? "Fee rule updated" : "Fee rule created");
      queryClient.invalidateQueries({ queryKey: ["accounting", "fee-rules"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/30" onClick={onClose} />
      <div className="w-96 bg-white shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <p className="font-semibold text-sm">{editRule ? "Edit Fee Rule" : "New Fee Rule"}</p>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Year (class + section) -> Batch */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Year <span className="text-red-500">*</span></Label>
              <YearSelect
                value={form.sectionId || form.classId}
                onChange={handleYearSelect}
                size="sm"
                placeholder="Select class & section"
              />
              <p className="text-[11px] text-gray-400">
                Academic year: {form.academicYear || "—"} (from the year switcher)
              </p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Batch <span className="text-red-500">*</span></Label>
              <Select
                value={form.batchId}
                onValueChange={(v) => set("batchId", v)}
                disabled={!selectedCourseId}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder={selectedCourseId ? "Select batch" : "Select a year first"} />
                </SelectTrigger>
                <SelectContent>
                  {batches.map((batch) => (
                    <SelectItem key={batch._id} value={batch._id}>{batch.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Admission fee */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Admission Fee (Rs)</Label>
            <Input
              type="number"
              min={0}
              value={form.admissionFee}
              onChange={(e) => set("admissionFee", e.target.value)}
              placeholder="0"
              className="h-9 text-sm"
            />
          </div>

          {/* Fee heads */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-xs font-medium">Fee Heads</Label>
              <Button variant="outline" size="sm" onClick={addCustomHead} className="h-6 text-xs px-2 gap-1">
                <Plus className="w-3 h-3" /> Add
              </Button>
            </div>
            <div className="space-y-2">
              {form.heads.map((h, i) => (
                <div key={i} className="rounded-lg border border-gray-100 bg-gray-50/50 p-2.5 space-y-2">
                  {/* Row 1 — category type + display name + delete */}
                  <div className="flex items-center gap-2">
                    <Select
                      value={h.headKey}
                      onValueChange={(v) => {
                        // Follow the catalog name unless the label was customised.
                        const followsCatalog = h.label === "" || h.label === labelOf(h.headKey);
                        updateHead(i, { headKey: v, label: followsCatalog ? labelOf(v) : h.label });
                      }}
                    >
                      <SelectTrigger className="h-7 text-xs w-28 shrink-0"><SelectValue /></SelectTrigger>
                      <SelectContent>{headOptions.map((o) => <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>)}</SelectContent>
                    </Select>
                    <Input
                      value={h.label}
                      onChange={(e) => updateHead(i, { label: e.target.value })}
                      placeholder="Fee name (e.g. Annual Sports Fee)"
                      className="h-7 text-xs flex-1 min-w-0"
                    />
                    <button onClick={() => removeHead(i)} className="shrink-0 text-red-400 hover:text-red-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {/* Row 2 — amount + billing frequency */}
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      value={h.defaultAmount}
                      onChange={(e) => updateHead(i, { defaultAmount: parseFloat(e.target.value) || 0 })}
                      placeholder="0"
                      className="h-7 text-xs flex-1 min-w-0"
                      title={freqAmountLabel(h.billingFrequency)}
                    />
                    <Select
                      value={h.billingFrequency}
                      onValueChange={(v) => updateHead(i, { billingFrequency: v as BillingFrequency })}
                    >
                      <SelectTrigger className="h-7 text-xs w-36 shrink-0"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {BILLING_FREQ_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {/* Row 3 — charge month (for non-monthly frequencies) + optional */}
                  <div className="flex items-center gap-2">
                    {h.billingFrequency !== "MONTHLY" && h.billingFrequency !== "ONE_TIME" ? (
                      <>
                        <span className="text-[10px] text-gray-400 shrink-0">First charge:</span>
                        <Select
                          value={String(h.chargeMonth)}
                          onValueChange={(v) => updateHead(i, { chargeMonth: parseInt(v, 10) })}
                        >
                          <SelectTrigger className="h-7 text-xs w-28 shrink-0"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {MONTH_NAMES.slice(1).map((name, idx) => (
                              <SelectItem key={idx + 1} value={String(idx + 1)}>{name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <span className="text-[10px] text-indigo-400 flex-1 truncate">
                          {chargeMonthsLabel(h.billingFrequency, h.chargeMonth)}
                        </span>
                      </>
                    ) : (
                      <span className="text-[10px] text-gray-300 flex-1">
                        {h.billingFrequency === "ONE_TIME" ? "Charged at admission only" : "Charged every month"}
                      </span>
                    )}
                    <label className="flex items-center gap-1.5 text-[10px] text-gray-500 cursor-pointer shrink-0 ml-auto">
                      <input
                        type="checkbox"
                        checked={h.isOptional}
                        onChange={(e) => updateHead(i, { isOptional: e.target.checked })}
                        className="w-3 h-3 rounded"
                      />
                      Optional
                    </label>
                  </div>
                </div>
              ))}
              {form.heads.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-3">
                  Add fee heads above
                </p>
              )}
              <p className="text-[11px] text-gray-400 pt-1">
                Use the Add button to include custom heads at the end.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100">
          <Button
            onClick={() => mutate()}
            disabled={isPending || !form.academicYear || !form.batchId || !form.classId}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white gap-2"
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {editRule ? "Update Rule" : "Create Rule"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Rule card ─────────────────────────────────────────────────────────────────

function RuleCard({
  rule,
  onEdit,
}: {
  rule: FeeRuleRecord;
  onEdit: () => void;
}) {
  const queryClient = useQueryClient();
  const className = typeof rule.classId === "string" ? rule.classId : rule.classId.name;
  const sectionName = rule.sectionId ? (typeof rule.sectionId === "string" ? rule.sectionId : rule.sectionId.name) : null;
  const batchName = rule.batchId ? (typeof rule.batchId === "string" ? rule.batchId : rule.batchId.name) : null;

  const monthlyTotal = rule.heads
    .filter((h) => (h.billingFrequency ?? "MONTHLY") === "MONTHLY")
    .reduce((s, h) => s + h.defaultAmount, 0);

  const { mutate: toggle, isPending: toggling } = useMutation({
    mutationFn: () => accountingApi.updateFeeRule(rule._id, { isActive: !rule.isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["accounting", "fee-rules"] }),
    onError: () => toast.error("Failed to change status"),
  });

  return (
    <div className={`bg-white rounded-xl border shadow-sm p-4 space-y-3 transition-all ${rule.isActive ? "border-gray-100" : "border-dashed border-gray-200 opacity-60"}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-sm text-gray-900">{formatClassLabel(className, sectionName)}</p>
          <p className="text-xs text-gray-400">{batchName ? `${batchName} · ` : ""}{rule.academicYear ?? "All years"}</p>
        </div>
        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${rule.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-gray-100 text-gray-500 border-gray-200"}`}>
          {rule.isActive ? "Active" : "Inactive"}
        </span>
      </div>

      <div className="space-y-1 text-xs">
        <div className="flex justify-between text-gray-600">
          <span>Admission Fee</span>
          <span className="font-mono">Rs {rule.admissionFee.toLocaleString("en-IN")}</span>
        </div>
        {rule.heads.slice(0, 3).map((h, i) => (
          <div key={i} className="flex justify-between items-center text-gray-500">
            <span className="truncate">{h.label}</span>
            <span className="flex items-center gap-1.5 shrink-0">
              <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-gray-100 text-gray-400">
                {freqBadge(h.billingFrequency ?? "MONTHLY")}
              </span>
              <span className="font-mono">Rs {h.defaultAmount.toLocaleString("en-IN")}</span>
            </span>
          </div>
        ))}
        {rule.heads.length > 3 && (
          <p className="text-gray-400">+ {rule.heads.length - 3} more</p>
        )}
        <div className="flex justify-between font-semibold text-gray-800 border-t border-gray-100 pt-1">
          <span>Monthly recurring</span>
          <span className="font-mono">Rs {monthlyTotal.toLocaleString("en-IN")}</span>
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <Button variant="outline" size="sm" onClick={onEdit} className="flex-1 h-7 text-xs gap-1">
          <Edit2 className="w-3 h-3" /> Edit
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => toggle()}
          disabled={toggling}
          className={`h-7 text-xs gap-1 ${rule.isActive ? "text-amber-700 border-amber-200 hover:bg-amber-50" : "text-emerald-700 border-emerald-200 hover:bg-emerald-50"}`}
        >
          {toggling ? <Loader2 className="w-3 h-3 animate-spin" /> : <Power className="w-3 h-3" />}
          {rule.isActive ? "Deactivate" : "Activate"}
        </Button>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function FeeRulesManagement() {
  const [slideOpen, setSlideOpen] = useState(false);
  const [editRule, setEditRule] = useState<FeeRuleRecord | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["accounting", "fee-rules"],
    queryFn: () => accountingApi.getFeeRules(),
    staleTime: 60_000,
  });
  const rules = data?.rules ?? [];

  const openNew = () => { setEditRule(null); setSlideOpen(true); };
  const openEdit = (r: FeeRuleRecord) => { setEditRule(r); setSlideOpen(true); };

  return (
    <>
      <FeeRuleForm open={slideOpen} editRule={editRule} onClose={() => setSlideOpen(false)} />

      <div className="space-y-4 max-w-4xl">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{rules.length} rules</p>
          <Button onClick={openNew} className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2 h-9">
            <Plus className="w-4 h-4" /> New Rule
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
          </div>
        ) : rules.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-dashed border-gray-200">
            <p className="text-gray-400 text-sm mb-3">No fee rules found</p>
            <Button onClick={openNew} variant="outline" className="gap-1.5">
              <Plus className="w-4 h-4" /> Add first rule
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rules.map((rule) => (
              <RuleCard key={rule._id} rule={rule} onEdit={() => openEdit(rule)} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}