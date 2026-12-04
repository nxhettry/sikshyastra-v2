"use client";

import { useState } from "react";
import {
  Lock,
  Plus,
  Edit,
  Trash2,
  Loader2,
  Percent,
  DollarSign,
  X,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import type {
  ScholarshipScheme,
  ScholarshipSchemeInput,
  AwardableDuration,
  DiscountType,
} from "@/service/accounting/api";
import {
  useDeleteScholarshipScheme,
  useSaveScholarshipScheme,
  useScholarshipAccess,
  useScholarshipSchemes,
} from "@/hooks/useScholarships";
import { useFeeHeadOptions } from "@/hooks/useFeeHeads";
import { useAutoBilling } from "@/hooks/useAutoBilling";
import { ALL_FEE_HEADS_LABEL, DURATION_OPTIONS, durationLabel } from "./scholarship-constants";

// ── Constants ──────────────────────────────────────────────────────────────────

const EMPTY_FORM: ScholarshipSchemeInput = {
  name: "",
  description: "",
  discountType: "PERCENTAGE",
  discountValue: 0,
  targetHeads: [],
  defaultDuration: "FULL_PROGRAM",
  isActive: true,
};

/** Without fee setup a scheme is a flat credit granted once per academic year. */
const YEAR_CREDIT_FORM: ScholarshipSchemeInput = {
  ...EMPTY_FORM,
  discountType: "FLAT_AMOUNT",
  defaultDuration: "ONE_TIME",
};

const toAwardable = (d: ScholarshipScheme["defaultDuration"]): AwardableDuration =>
  d === "TERM" || d === "CUSTOM" ? "BILLING_CYCLES" : d;

// ── Slide-over form ────────────────────────────────────────────────────────────

function SchemeForm({
  editScheme,
  onClose,
}: {
  editScheme?: ScholarshipScheme;
  onClose: () => void;
}) {
  const isEdit = !!editScheme;
  const autoBilling = useAutoBilling();
  // Awarded schemes keep their discount so existing awards don't silently change.
  const discountLocked = (editScheme?.awardCount ?? 0) > 0;

  const [form, setForm] = useState<ScholarshipSchemeInput>(() =>
    editScheme
      ? {
          name: editScheme.name,
          description: editScheme.description ?? "",
          discountType: editScheme.discountType,
          discountValue: editScheme.discountValue,
          targetHeads: [...editScheme.targetHeads],
          defaultDuration: toAwardable(editScheme.defaultDuration),
          isActive: editScheme.isActive,
        }
      : autoBilling
        ? EMPTY_FORM
        : YEAR_CREDIT_FORM
  );

  const set = (patch: Partial<ScholarshipSchemeInput>) =>
    setForm((f) => ({ ...f, ...patch }));

  const toggleHead = (key: string) =>
    set({
      targetHeads: form.targetHeads.includes(key)
        ? form.targetHeads.filter((h) => h !== key)
        : [...form.targetHeads, key],
    });

  const mutation = useSaveScholarshipScheme(editScheme?.id);
  const { options: headOptions } = useFeeHeadOptions(editScheme?.targetHeads);
  const isFlat = form.discountType === "FLAT_AMOUNT";
  // Locked schemes keep their heads; other flat schemes apply to every fee head.
  const showHeadPicker = !isFlat || (discountLocked && form.targetHeads.length > 0);

  const submit = () =>
    mutation.mutate(
      {
        ...form,
        targetHeads: showHeadPicker ? form.targetHeads : [],
        defaultDuration: autoBilling ? form.defaultDuration : "ONE_TIME",
      },
      { onSuccess: onClose }
    );

  const changeDiscountType = (v: DiscountType) =>
    set({
      discountType: v,
      ...(v === "PERCENTAGE" && form.defaultDuration === "ONE_TIME" && { defaultDuration: "FULL_PROGRAM" }),
    });

  const isValid =
    form.name.trim().length > 0 &&
    form.discountValue > 0 &&
    (!showHeadPicker || form.targetHeads.length > 0) &&
    (isFlat || form.discountValue <= 100);

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/30" onClick={onClose} />
      <div className="w-96 bg-white shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b flex items-center justify-between">
          <p className="font-semibold text-sm">
            {isEdit ? "Edit Scholarship Scheme" : "New Scholarship Scheme"}
          </p>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-xl leading-none">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Scheme Name <span className="text-red-500">*</span>
            </Label>
            <Input
              value={form.name}
              onChange={(e) => set({ name: e.target.value })}
              placeholder="e.g. Staff Child Scholarship"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Description</Label>
            <Textarea
              value={form.description ?? ""}
              onChange={(e) => set({ description: e.target.value })}
              rows={2}
              className="text-sm"
              placeholder="Optional notes about eligibility, rules, etc."
            />
          </div>

          {discountLocked && (
            <p className="flex items-start gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-800">
              <Lock className="mt-0.5 h-3 w-3 shrink-0" />
              Awarded {editScheme!.awardCount} time(s), so the discount type, value and fee
              heads are locked. Create a new scheme and deactivate this one to change them.
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                Discount Type <span className="text-red-500">*</span>
              </Label>
              <Select
                value={form.discountType}
                onValueChange={changeDiscountType}
                disabled={discountLocked || !autoBilling}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(autoBilling || form.discountType === "PERCENTAGE") && (
                    <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                  )}
                  <SelectItem value="FLAT_AMOUNT">Flat Amount (Rs)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                Value <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400">
                  {form.discountType === "PERCENTAGE" ? (
                    <Percent className="w-3.5 h-3.5" />
                  ) : (
                    <span className="text-xs font-medium">Rs</span>
                  )}
                </span>
                <Input
                  type="number"
                  min={0}
                  max={form.discountType === "PERCENTAGE" ? 100 : undefined}
                  value={form.discountValue || ""}
                  onChange={(e) =>
                    set({ discountValue: parseFloat(e.target.value) || 0 })
                  }
                  disabled={discountLocked}
                  className="pl-8"
                />
              </div>
              {form.discountType === "PERCENTAGE" && form.discountValue > 100 && (
                <p className="text-[11px] text-red-500">Cannot exceed 100%</p>
              )}
            </div>
          </div>

          {!autoBilling ? (
            <p className="text-[11px] text-gray-500">
              A yearly credit: when awarded, this amount comes off the student&apos;s unpaid outstanding
              balance of the chosen academic year first, then their unpaid charges for the selected fee
              heads. Anything left over is taken off that year&apos;s next Bulk Charges.
            </p>
          ) : (
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Default duration</Label>
            <Select
              value={form.defaultDuration}
              onValueChange={(v: AwardableDuration) => set({ defaultDuration: v })}
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DURATION_OPTIONS.map((o) => (
                  <SelectItem
                    key={o.value}
                    value={o.value}
                    disabled={o.value === "ONE_TIME" && form.discountType === "PERCENTAGE"}
                  >
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-gray-500">
              Pre-selected when awarding; it can be changed per student. A flat amount is
              one total per bill, shared across the selected fee heads, repeated every
              billing cycle (month, quarter, half-year or year, per the student&apos;s course)
              in the period.
            </p>
          </div>
          )}

          {!showHeadPicker ? (
            <div className="space-y-1">
              <Label className="text-xs font-medium">Applies To</Label>
              <p className="text-[11px] text-gray-500">
                {ALL_FEE_HEADS_LABEL}: the flat amount comes off the student&apos;s charges of any fee head.
              </p>
            </div>
          ) : (
          <div className="space-y-2">
            <Label className="text-xs font-medium">
              Applies To <span className="text-red-500">*</span>
            </Label>
            <p className="text-[11px] text-gray-500">
              Select which fee heads this discount applies to during fee billing.
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {headOptions.map((head) => (
                <label
                  key={head.key}
                  className="flex items-center gap-2 rounded border border-gray-200 px-2.5 py-1.5 cursor-pointer hover:bg-gray-50 text-xs"
                >
                  <Checkbox
                    checked={form.targetHeads.includes(head.key)}
                    onCheckedChange={() => toggleHead(head.key)}
                    disabled={discountLocked}
                  />
                  {head.label}
                </label>
              ))}
            </div>
          </div>
          )}

          <div className="flex items-center gap-2">
            <Checkbox
              id="isActive"
              checked={form.isActive}
              onCheckedChange={(v) => set({ isActive: Boolean(v) })}
            />
            <label htmlFor="isActive" className="text-xs font-medium cursor-pointer">
              Active (available for awarding to students)
            </label>
          </div>
        </div>

        <div className="p-5 border-t">
          <Button
            onClick={submit}
            disabled={mutation.isPending || !isValid}
            className="w-full gap-2"
          >
            {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Scheme"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function ScholarshipSchemesView() {
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ScholarshipScheme | undefined>();

  const { canManage } = useScholarshipAccess();
  const { data: schemes = [], isLoading } = useScholarshipSchemes();
  const deleteMutation = useDeleteScholarshipScheme();
  const { labelOf } = useFeeHeadOptions();
  const autoBilling = useAutoBilling();

  return (
    <>
      {formOpen && (
        <SchemeForm
          editScheme={editTarget}
          onClose={() => {
            setFormOpen(false);
            setEditTarget(undefined);
          }}
        />
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              Scholarship Schemes
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Define reusable discount rules. Award them to students during enrollment
              or from the student&apos;s accounting tab.
            </p>
          </div>
          {canManage && (
            <Button
              size="sm"
              onClick={() => {
                setEditTarget(undefined);
                setFormOpen(true);
              }}
              className="gap-1.5"
            >
              <Plus className="w-4 h-4" /> New Scheme
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          </div>
        ) : schemes.length === 0 ? (
          <div className="rounded-lg border-2 border-dashed border-gray-200 dark:border-gray-700 py-10 text-center">
            <DollarSign className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500 dark:text-gray-400">
              No scholarship schemes configured yet.
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Create a scheme above, then award it to individual students.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {schemes.map((scheme) => (
              <div
                key={scheme.id}
                className="flex items-start gap-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-900/30">
                  {scheme.discountType === "PERCENTAGE" ? (
                    <Percent className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  ) : (
                    <DollarSign className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {scheme.name}
                    </p>
                    <Badge
                      className={
                        scheme.discountType === "PERCENTAGE"
                          ? "text-[10px] bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300"
                          : "text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                      }
                    >
                      {scheme.discountType === "PERCENTAGE"
                        ? `${scheme.discountValue}%`
                        : `Rs ${scheme.discountValue.toLocaleString()}`}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      {autoBilling ? durationLabel(scheme.defaultDuration) : "Yearly credit"}
                    </Badge>
                    {scheme.isActive ? (
                      <span className="flex items-center gap-1 text-[10px] text-emerald-600">
                        <CheckCircle2 className="w-3 h-3" /> Active
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] text-gray-400">
                        <XCircle className="w-3 h-3" /> Inactive
                      </span>
                    )}
                  </div>
                  {scheme.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {scheme.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {scheme.targetHeads.length === 0 ? (
                      <Badge variant="outline" className="text-[10px]">
                        {ALL_FEE_HEADS_LABEL}
                      </Badge>
                    ) : (
                      scheme.targetHeads.map((h) => (
                        <Badge
                          key={h}
                          variant="outline"
                          className="text-[10px] capitalize"
                        >
                          {labelOf(h)}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>

                {canManage && (
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        setEditTarget(scheme);
                        setFormOpen(true);
                      }}
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </Button>
                    {scheme.awardCount === 0 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                        onClick={() => {
                          if (confirm(`Delete "${scheme.name}"? This cannot be undone.`)) {
                            deleteMutation.mutate(scheme.id);
                          }
                        }}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
