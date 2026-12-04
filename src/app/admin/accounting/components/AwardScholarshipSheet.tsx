"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { Award, Loader2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import { useAutoBilling } from "@/hooks/useAutoBilling";
import { useStudentBillingCycles } from "@/hooks/useCourseSessions";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { toDayKey } from "@/lib/calendar";
import {
  useAwardScholarship,
  useScholarshipPreview,
  useScholarshipSchemes,
} from "@/hooks/useScholarships";
import type {
  AwardableDuration,
  AwardScholarshipInput,
  ScholarshipApplyFrom,
} from "@/service/accounting/api";
import {
  APPLY_FROM_OPTIONS,
  DURATION_OPTIONS,
  durationLabel,
  formatRs,
} from "./scholarship-constants";

const CURRENT = "__current__";
const NEXT_BILL = "__next__";
const MAX_CYCLES = 60;

type YearOption = { id: string; title: string };

interface Props {
  studentId: string;
  onClose: () => void;
}

function AwardScholarshipSheetImpl({ studentId, onClose }: Props) {
  const [schemeId, setSchemeId] = useState("");
  const [duration, setDuration] = useState<AwardableDuration | null>(null);
  const [yearId, setYearId] = useState(CURRENT);
  const [cycleStart, setCycleStart] = useState(CURRENT);
  const [cycleCount, setCycleCount] = useState(1);
  const [oneTimePeriod, setOneTimePeriod] = useState(NEXT_BILL);
  const [applyFrom, setApplyFrom] = useState<ScholarshipApplyFrom>("UNPAID_ONLY");
  const [remarks, setRemarks] = useState("");

  // Without fee setup every award is a flat yearly credit (see the scheme form).
  const autoBilling = useAutoBilling();
  const { data: allSchemes = [], isLoading: schemesLoading } = useScholarshipSchemes(true);
  const schemes = useMemo(
    () => (autoBilling ? allSchemes : allSchemes.filter((s) => s.discountType === "FLAT_AMOUNT")),
    [allSchemes, autoBilling],
  );
  const scheme = schemes.find((s) => s.id === schemeId);
  const schemeDuration = scheme?.defaultDuration;
  const effectiveDuration: AwardableDuration = !autoBilling
    ? "ONE_TIME"
    : (duration ??
      (schemeDuration === "TERM" || schemeDuration === "CUSTOM" ? "BILLING_CYCLES" : schemeDuration) ??
      "FULL_PROGRAM");

  const needsYear = effectiveDuration === "ACADEMIC_YEAR" || !autoBilling;
  const { data: yearsResponse } = useAcademicYears(undefined, { enabled: needsYear });
  const years: YearOption[] = useMemo(
    () => (yearsResponse?.data ?? []).map((y: YearOption) => ({ id: y.id, title: y.title })),
    [yearsResponse],
  );
  const needsCycles = autoBilling && (effectiveDuration === "BILLING_CYCLES" || effectiveDuration === "ONE_TIME");
  const { data: cycles } = useStudentBillingCycles(studentId, needsCycles);
  const cycleOptions = cycles?.options ?? [];

  const request = useMemo<AwardScholarshipInput>(
    () => !autoBilling
      ? {
          schemeId,
          durationType: "ONE_TIME",
          remarks: remarks || undefined,
          ...(yearId !== CURRENT && { academicYearId: yearId }),
        }
      : ({
      schemeId,
      durationType: effectiveDuration,
      applyFrom,
      remarks: remarks || undefined,
      ...(effectiveDuration === "ACADEMIC_YEAR" && yearId !== CURRENT && { academicYearId: yearId }),
      ...(effectiveDuration === "BILLING_CYCLES" && {
        cycleCount,
        ...(cycleStart !== CURRENT && { cycleStart }),
      }),
      ...(effectiveDuration === "ONE_TIME" && {
        oneTimePeriod: oneTimePeriod === NEXT_BILL ? null : oneTimePeriod,
      }),
    }),
    [autoBilling, schemeId, effectiveDuration, applyFrom, remarks, yearId, cycleStart, cycleCount, oneTimePeriod],
  );

  const isComplete = Boolean(schemeId);
  const debouncedRequest = useDebouncedValue(request, 400);
  const preview = useScholarshipPreview(studentId, debouncedRequest, isComplete);
  const award = useAwardScholarship(studentId);

  const submit = useCallback(
    () => award.mutate(request, { onSuccess: onClose }),
    [award, request, onClose],
  );

  const oneTimeBlocked = scheme?.discountType === "PERCENTAGE";

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/30" onClick={onClose} />
      <div className="w-96 bg-white shadow-2xl flex flex-col">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <p className="font-semibold text-sm">Award Scholarship</p>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Scheme <span className="text-red-500">*</span>
            </Label>
            {schemesLoading ? (
              <p className="text-xs text-gray-400 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> Loading…
              </p>
            ) : (
              <Select
                value={schemeId}
                onValueChange={(v) => {
                  setSchemeId(v);
                  setDuration(null);
                }}
              >
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Select a scheme" />
                </SelectTrigger>
                <SelectContent>
                  {schemes.length === 0 && (
                    <p className="px-2 py-1.5 text-xs text-gray-400">
                      {autoBilling ? "No active schemes" : "No flat-amount schemes"}
                    </p>
                  )}
                  {schemes.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {autoBilling && (
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">How long does it apply?</Label>
            <Select
              value={effectiveDuration}
              onValueChange={(v: AwardableDuration) => setDuration(v)}
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DURATION_OPTIONS.map((o) => (
                  <SelectItem
                    key={o.value}
                    value={o.value}
                    disabled={o.value === "ONE_TIME" && oneTimeBlocked}
                  >
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-gray-400">
              {DURATION_OPTIONS.find((o) => o.value === effectiveDuration)?.hint}
              {oneTimeBlocked && " · One-time needs a flat-amount scheme."}
            </p>
          </div>
          )}

          {needsYear && (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Academic year</Label>
              <Select value={yearId} onValueChange={setYearId}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CURRENT}>Student&apos;s current year</SelectItem>
                  {years.map((y) => (
                    <SelectItem key={y.id} value={y.id}>
                      {y.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {effectiveDuration === "BILLING_CYCLES" && (
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs font-medium">Starting {cycles?.noun ?? "cycle"}</Label>
                <Select value={cycleStart} onValueChange={setCycleStart}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={CURRENT}>Current {cycles?.noun ?? "cycle"}</SelectItem>
                    {cycleOptions.map((o) => (
                      <SelectItem key={o.start} value={o.start}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">How many</Label>
                <Input
                  type="number"
                  min={1}
                  max={MAX_CYCLES}
                  value={cycleCount}
                  onChange={(e) =>
                    setCycleCount(Math.min(MAX_CYCLES, Math.max(1, Number(e.target.value) || 1)))
                  }
                  className="h-9"
                />
              </div>
            </div>
          )}

          {autoBilling && effectiveDuration === "ONE_TIME" && (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Apply to bill</Label>
              <Select value={oneTimePeriod} onValueChange={setOneTimePeriod}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NEXT_BILL}>Next bill</SelectItem>
                  {cycleOptions.map((o) => (
                    <SelectItem key={o.start} value={o.start}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-gray-400">
                Any unused amount carries to later bills.
              </p>
            </div>
          )}

          {autoBilling && (
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Already-billed periods</Label>
            <Select
              value={applyFrom}
              onValueChange={(v: ScholarshipApplyFrom) => setApplyFrom(v)}
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {APPLY_FROM_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-gray-400">
              {APPLY_FROM_OPTIONS.find((o) => o.value === applyFrom)?.hint}
            </p>
          </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Remarks</Label>
            <Textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={2}
              className="text-sm"
            />
          </div>

          {isComplete && (
            <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-3 text-xs space-y-1">
              {preview.isFetching ? (
                <p className="flex items-center gap-1 text-indigo-600">
                  <Loader2 className="w-3 h-3 animate-spin" /> Calculating impact…
                </p>
              ) : preview.isError ? (
                <p className="text-red-600">{(preview.error as Error).message}</p>
              ) : preview.data?.yearCredit ? (
                <>
                  <p className="font-medium text-indigo-900">
                    Year credit of {formatRs(preview.data.yearCredit.amount)}
                  </p>
                  <p className="text-indigo-800">
                    {formatRs(preview.data.retroactive.total)} comes off the outstanding balance and unpaid charges now.
                  </p>
                  {preview.data.yearCredit.pending > 0 && (
                    <p className="text-indigo-800">
                      {formatRs(preview.data.yearCredit.pending)} waits for this year&apos;s next Bulk Charges.
                    </p>
                  )}
                </>
              ) : preview.data ? (
                <>
                  <p className="font-medium text-indigo-900">
                    {durationLabel(preview.data.durationType)}
                  </p>
                  <p className="text-indigo-800">
                    {toDayKey(preview.data.validFrom)} →{" "}
                    {preview.data.validUntil ? toDayKey(preview.data.validUntil) : "graduation"}
                  </p>
                  <p className="text-indigo-800">
                    {preview.data.retroactive.periods.length > 0
                      ? `Outstanding drops by ${formatRs(preview.data.retroactive.total)} across ${preview.data.retroactive.periods.length} billed period(s).`
                      : "No already-billed periods are affected. It applies to upcoming bills."}
                  </p>
                  {preview.data.retroactive.creditNoteAmount > 0 && (
                    <p className="text-indigo-800">
                      {formatRs(preview.data.retroactive.creditNoteAmount)} already paid becomes
                      advance credit (credit note issued).
                    </p>
                  )}
                </>
              ) : null}
            </div>
          )}
        </div>

        <div className="p-4 border-t">
          <Button
            onClick={submit}
            disabled={award.isPending || !isComplete || preview.isError}
            className="w-full gap-2"
          >
            {award.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            <Award className="w-4 h-4" /> Award Scholarship
          </Button>
        </div>
      </div>
    </div>
  );
}

export const AwardScholarshipSheet = memo(AwardScholarshipSheetImpl);
