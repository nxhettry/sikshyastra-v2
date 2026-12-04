"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  Plus,
  Printer,
  Search,
  User,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DualDateInput } from "@/components/DualDateInput";

import {
  accountingApi,
  type AdmissionCandidate,
  type AdmissionCreateResponse,
  type FeeHeadKey,
  type AdmissionScholarshipPreviewInput,
  type ReceiptData,
} from "@/service/accounting/api";
import { useAdmissionScholarshipPreview } from "@/hooks/useScholarships";
import { useAutoBilling } from "@/hooks/useAutoBilling";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAcademicYearContext } from "@/hooks/useAcademicYearContext";
import { useBatches } from "@/hooks/useBatch";
import { useFeeHeadOptions } from "@/hooks/useFeeHeads";
import { YearSelect } from "@/components/YearSelect";
import type { YearOption } from "@/hooks/useYearOptions";
import { formatBs, todayAd } from "../lib/bs-format";
import { printWindowWhenReady } from "@/lib/print-when-ready";
import { escapeHtml, renderSchoolIdentityHtml } from "@/lib/school-name";

interface FeeLineItem {
  headKey: FeeHeadKey;
  label: string;
  amount: number;
}

interface FormData {
  academicYear: string;
  batchId: string;
  classId: string;
  sectionId: string;
  admissionDate: string;
  feeLines: FeeLineItem[];
  customCharges: FeeLineItem[];
  discounts: FeeLineItem[];
  initialPaymentAmount: string;
  initialPaymentMethod:
    | "cash"
    | "bank_transfer"
    | "upi"
    | "card"
    | "online"
    | "other";
}

const EMPTY: FormData = {
  academicYear: "",
  batchId: "",
  classId: "",
  sectionId: "",
  admissionDate: todayAd(),
  feeLines: [],
  customCharges: [],
  discounts: [],
  initialPaymentAmount: "",
  initialPaymentMethod: "cash",
};

const PAY_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "online", label: "Online" },
  { value: "other", label: "Other" },
];

const EMPTY_LINES: FeeLineItem[] = [];
const SEARCH_MIN_LENGTH = 2;
const STEPS = ["Student", "Academic / Fees", "Confirm"];

function useDebounce(value: string, delay = 350) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

function StepBar({ current }: { current: number }) {
  return (
    <div className="mb-6 flex items-center gap-0">
      {STEPS.map((label, index) => {
        const done = index < current;
        const active = index === current;

        return (
          <div key={label} className="flex min-w-0 flex-1 items-center">
            <div className="flex shrink-0 items-center gap-2">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold transition-all ${
                  done
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : active
                      ? "border-indigo-600 bg-white text-indigo-600"
                      : "border-gray-200 bg-white text-gray-400"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </div>
              <span
                className={`hidden text-xs font-medium sm:block ${
                  active
                    ? "text-indigo-600"
                    : done
                      ? "text-gray-600"
                      : "text-gray-400"
                }`}
              >
                {label}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <div
                className={`mx-2 h-0.5 flex-1 rounded ${
                  done ? "bg-indigo-500" : "bg-gray-200"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Step1({
  selectedStudent,
  onSelect,
}: {
  selectedStudent: AdmissionCandidate | null;
  onSelect: (student: AdmissionCandidate) => void;
}) {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query.trim());
  const isSearching = debouncedQuery.length >= SEARCH_MIN_LENGTH;
  const { selectedYear } = useAcademicYearContext();
  const academicYear = selectedYear?.title;

  // Always-on: pending students (isActive=false, no admission yet) — lightweight query
  const { data: pendingData, isLoading: pendingLoading } = useQuery({
    queryKey: ["accounting", "admission-candidates", "pending", academicYear],
    queryFn: () =>
      accountingApi.listAdmissionCandidates(undefined, { pendingOnly: true, academicYear }),
    staleTime: 60_000,
  });

  // On-demand: full search when user types ≥ SEARCH_MIN_LENGTH chars
  const { data: searchData, isLoading: searchLoading } = useQuery({
    queryKey: ["accounting", "admission-candidates", debouncedQuery, academicYear],
    queryFn: () => accountingApi.listAdmissionCandidates(debouncedQuery, { academicYear }),
    enabled: isSearching,
    placeholderData: (previous) => previous,
    staleTime: 30_000,
  });

  const candidates = isSearching ? (searchData ?? []) : (pendingData ?? []);
  const isLoading = isSearching ? searchLoading : pendingLoading;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-gray-900">
          Select Student From MIS
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Pending students are shown automatically. Search by name, phone, or username to find others.
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input
          placeholder="Search by name, phone, username..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-10 pl-9"
        />
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          {isSearching ? "Searching..." : "Loading pending students..."}
        </div>
      )}

      {!isLoading && candidates.length === 0 && (
        <p className="py-8 text-center text-sm text-gray-400">
          {isSearching ? "No student found" : "No students pending admission"}
        </p>
      )}

      {!isLoading && candidates.length > 0 && (
        <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
          {isSearching ? `Search results (${candidates.length})` : `Pending admission · ${candidates.length}`}
        </p>
      )}

      <div className="space-y-2">
        {candidates.map((student) => {
          const selected = selectedStudent?._id === student._id;
          const blocked = Boolean(student.alreadyAdmitted);

          return (
            <button
              key={student._id}
              type="button"
              disabled={blocked}
              onClick={() => !blocked && onSelect(student)}
              className={`w-full rounded-xl border p-4 text-left transition-all ${
                blocked
                  ? "cursor-not-allowed border-gray-100 bg-gray-50 opacity-60"
                  : selected
                    ? "border-indigo-300 bg-indigo-50/60"
                    : "border-gray-100 bg-white hover:border-indigo-200 hover:bg-indigo-50/30"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-900">
                    {student.fullname}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {student.phone}
                    {student.email ? ` · ${student.email}` : ""}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-500">
                    @{student.username}
                    {student.admissionNumber
                      ? ` · ${student.admissionNumber}`
                      : " · No admission number yet"}
                  </p>
                  {(student.academicYear ||
                    student.className ||
                    student.sectionName ||
                    student.batchName) && (
                    <p className="mt-1 text-[11px] text-gray-400">
                      {[
                        student.academicYear,
                        student.className,
                        student.sectionName,
                        student.batchName,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  {blocked && (
                    <p className="mt-1 text-[11px] font-medium text-amber-600">
                      Already admitted{academicYear ? ` for ${academicYear}` : ""}
                      {student.admittedBatchName ? ` · ${student.admittedBatchName}` : ""}
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                    blocked
                      ? "border-amber-200 bg-amber-50 text-amber-700"
                      : selected
                        ? "border-indigo-200 bg-white text-indigo-700"
                        : "border-violet-200 bg-violet-50 text-violet-700"
                  }`}
                >
                  {blocked ? "Already Admitted" : selected ? "Selected" : "Pending"}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {selectedStudent && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100">
              <User className="h-5 w-5 text-emerald-700" />
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-900">
                {selectedStudent.fullname}
              </p>
              <p className="text-xs text-emerald-700">
                {selectedStudent.phone} · @{selectedStudent.username}
              </p>
              <p className="mt-1 text-[11px] text-emerald-700/80">
                Academic defaults from MIS will be loaded in the next step. You
                can override them before admission is finalized.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Heads the fee run bills every cycle; charging them at admission too would bill them twice. */
const billedByFeeRun = (head: { headKey: string; billingFrequency?: string; isOptional?: boolean }) =>
  head.headKey !== "admission" && !head.isOptional && head.billingFrequency !== "ONE_TIME";

const sumAmounts = (lines: FeeLineItem[]) =>
  lines.reduce((sum, line) => sum + (line.amount || 0), 0);

/** Lines actually submitted: unnamed custom rows are dropped. */
const submittedCharges = (data: FormData): FeeLineItem[] => [
  ...data.feeLines,
  ...data.customCharges.filter((item) => item.label),
];
const submittedDiscounts = (data: FormData): FeeLineItem[] =>
  data.discounts.filter((item) => item.label);

function ScholarshipRows({ lines }: { lines: FeeLineItem[] }) {
  return (
    <>
      {lines.map((line, index) => (
        <tr key={`scholarship-${index}`} className="border-b border-gray-50 bg-amber-50/40">
          <td className="px-4 py-2 text-sm text-amber-800">{line.label}</td>
          <td className="px-4 py-2 text-right font-mono text-sm text-amber-800">
            {line.amount.toLocaleString("en-US")}
          </td>
        </tr>
      ))}
    </>
  );
}

function Step2({
  data,
  onChange,
  scholarshipLines,
  isScholarshipLoading,
}: {
  data: FormData;
  onChange: (patch: Partial<FormData>) => void;
  scholarshipLines: FeeLineItem[];
  isScholarshipLoading: boolean;
}) {
  const { selectedYear: globalSelectedYear } = useAcademicYearContext();
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const { options: headOptions, labelOf } = useFeeHeadOptions();
  const autoBilling = useAutoBilling();

  // This screen no longer exposes its own Academic Year picker — it always
  // admits into the globally-selected year.
  useEffect(() => {
    if (globalSelectedYear?.title && data.academicYear !== globalSelectedYear.title) {
      onChange({ academicYear: globalSelectedYear.title });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalSelectedYear?.title]);

  // Batch (the admission cohort) stays an explicit choice here — unlike
  // every other screen, this is the one place a human actually has to
  // decide which intake wave a brand-new student joins. Narrowed to the
  // selected class's course and the current academic year.
  const { data: batchesData } = useBatches(
    { courseId: selectedCourseId || undefined, isActive: true },
    { enabled: !!selectedCourseId },
  );
  const batches = (batchesData?.batches ?? []).filter((batch) =>
    data.academicYear ? batch.academicYear === data.academicYear : true,
  );

  const handleYearSelect = (option: YearOption | null) => {
    const courseChanged = (option?.courseId ?? null) !== selectedCourseId;
    setSelectedCourseId(option?.courseId ?? null);
    onChange({
      classId: option?.classId || "",
      sectionId: option?.sectionId || "",
      ...(courseChanged ? { batchId: "" } : {}),
      feeLines: [],
    });
  };

  useQuery({
    queryKey: [
      "feeRule",
      data.classId,
      data.sectionId,
      data.batchId,
      data.academicYear,
      autoBilling,
    ],
    enabled: Boolean(data.classId && data.academicYear && data.batchId),
    staleTime: 60_000,
    queryFn: async () => {
      const rule = await accountingApi.resolveFeeRule({
        classId: data.classId,
        sectionId: data.sectionId || undefined,
        batchId: data.batchId || undefined,
        academicYear: data.academicYear || undefined,
      });

      if (rule) {
        const lines: FeeLineItem[] = [
          {
            headKey: "admission",
            label: "Admission Fee",
            amount: rule.admissionFee,
          },
          ...(rule.heads ?? []).filter((head) => !autoBilling || !billedByFeeRun(head)).map((head) => ({
            headKey: head.headKey,
            label: head.label,
            amount: head.defaultAmount,
          })),
        ];

        onChange({ feeLines: lines });
      }

      return rule;
    },
  });

  const totalFee = sumAmounts(data.feeLines) + sumAmounts(data.customCharges);
  const totalDiscount = sumAmounts(data.discounts) + sumAmounts(scholarshipLines);
  const netPayable = Math.max(0, totalFee - totalDiscount);
  const initialPayment = parseFloat(data.initialPaymentAmount) || 0;

  const addCharge = () =>
    onChange({
      customCharges: [
        ...data.customCharges,
        { headKey: "other", label: "", amount: 0 },
      ],
    });
  const addDiscount = () =>
    onChange({
      discounts: [
        ...data.discounts,
        { headKey: "other", label: "", amount: 0 },
      ],
    });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-gray-700">
            Year <span className="text-red-500">*</span>
          </Label>
          <YearSelect
            value={data.sectionId || data.classId}
            onChange={handleYearSelect}
            size="sm"
            placeholder="Select class & section"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-gray-700">
            Batch <span className="text-red-500">*</span>
          </Label>
          <Select
            value={data.batchId}
            onValueChange={(value) =>
              onChange({
                batchId: value,
                feeLines: [],
              })
            }
            disabled={!selectedCourseId}
          >
            <SelectTrigger className="h-9 text-sm">
              <SelectValue
                placeholder={selectedCourseId ? "Select batch" : "Select a year first"}
              />
            </SelectTrigger>
            <SelectContent>
              {batches.map((batch) => (
                <SelectItem key={batch._id} value={batch._id}>
                  {batch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-gray-700">
          Admission Date (BS)
        </Label>
        <div className="max-w-sm">
          <DualDateInput
            value={data.admissionDate}
            onChange={(value) => onChange({ admissionDate: value })}
            defaultMode="BS"
          />
        </div>
      </div>

      {scholarshipLines.length > 0 && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-[11px] text-amber-700">
          Scholarship discounts (highlighted below) come from this student&apos;s
          awards and are applied automatically. Change them from the student&apos;s
          Scholarships tab.
        </p>
      )}

      {data.feeLines.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-gray-100">
          <div className="border-b border-gray-100 bg-gray-50 px-4 py-2">
            <p className="text-xs font-semibold text-gray-600">
              Fee Details (from rule)
            </p>
            {autoBilling && (
              <p className="text-[11px] text-gray-400">
                Recurring fees are billed each billing cycle, not here.
              </p>
            )}
          </div>
          <table className="w-full text-sm">
            <tbody>
              {data.feeLines.map((line, index) => (
                <tr
                  key={`${line.headKey}-${index}`}
                  className="border-b border-gray-50 last:border-0"
                >
                  <td className="px-4 py-2 text-sm text-gray-700">
                    {line.label}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <Input
                      type="number"
                      min={0}
                      value={line.amount}
                      onChange={(event) => {
                        const nextLines = [...data.feeLines];
                        nextLines[index] = {
                          ...nextLines[index],
                          amount: parseFloat(event.target.value) || 0,
                        };
                        onChange({ feeLines: nextLines });
                      }}
                      className="ml-auto h-7 w-28 text-right text-sm"
                    />
                  </td>
                </tr>
              ))}

              {data.customCharges.map((line, index) => (
                <tr key={`charge-${index}`} className="border-b border-gray-50">
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      <Select
                        value={line.headKey}
                        onValueChange={(value: FeeHeadKey) => {
                          const nextLines = [...data.customCharges];
                          nextLines[index] = {
                            ...nextLines[index],
                            headKey: value,
                            label: nextLines[index].label || labelOf(value),
                          };
                          onChange({ customCharges: nextLines });
                        }}
                      >
                        <SelectTrigger className="h-7 w-32 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {headOptions.map((option) => (
                            <SelectItem key={option.key} value={option.key}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        value={line.label}
                        onChange={(event) => {
                          const nextLines = [...data.customCharges];
                          nextLines[index] = {
                            ...nextLines[index],
                            label: event.target.value,
                          };
                          onChange({ customCharges: nextLines });
                        }}
                        placeholder="Fee name"
                        className="h-7 text-sm"
                      />
                    </div>
                  </td>
                  <td className="flex items-center justify-end gap-2 px-4 py-2 text-right">
                    <Input
                      type="number"
                      min={0}
                      value={line.amount}
                      onChange={(event) => {
                        const nextLines = [...data.customCharges];
                        nextLines[index] = {
                          ...nextLines[index],
                          amount: parseFloat(event.target.value) || 0,
                        };
                        onChange({ customCharges: nextLines });
                      }}
                      className="h-7 w-28 text-right text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          customCharges: data.customCharges.filter(
                            (_, chargeIndex) => chargeIndex !== index,
                          ),
                        })
                      }
                      className="text-red-400 hover:text-red-600"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}

              <ScholarshipRows lines={scholarshipLines} />

              {data.discounts.map((line, index) => (
                <tr
                  key={`discount-${index}`}
                  className="border-b border-gray-50"
                >
                  <td className="px-4 py-2">
                    <Input
                      value={line.label}
                      onChange={(event) => {
                        const nextLines = [...data.discounts];
                        nextLines[index] = {
                          ...nextLines[index],
                          label: event.target.value,
                        };
                        onChange({ discounts: nextLines });
                      }}
                      placeholder="Discount name"
                      className="h-7 w-36 border-green-200 text-sm"
                    />
                  </td>
                  <td className="flex items-center justify-end gap-2 px-4 py-2 text-right">
                    <Input
                      type="number"
                      min={0}
                      value={line.amount}
                      onChange={(event) => {
                        const nextLines = [...data.discounts];
                        nextLines[index] = {
                          ...nextLines[index],
                          amount: parseFloat(event.target.value) || 0,
                        };
                        onChange({ discounts: nextLines });
                      }}
                      className="h-7 w-28 border-green-200 text-right text-sm text-green-700"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          discounts: data.discounts.filter(
                            (_, discountIndex) => discountIndex !== index,
                          ),
                        })
                      }
                      className="text-red-400 hover:text-red-600"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="space-y-1 bg-gray-50 px-4 py-2.5 text-xs">
            <div className="flex justify-between text-gray-600">
              <span>Total Fee</span>
              <span className="font-mono">
                Rs. {totalFee.toLocaleString("en-US")}
              </span>
            </div>
            {isScholarshipLoading && (
              <div className="flex items-center gap-1 text-gray-400">
                <Loader2 className="h-3 w-3 animate-spin" />
                Checking scholarships…
              </div>
            )}
            {totalDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>(-) Discount</span>
                <span className="font-mono">
                  Rs. {totalDiscount.toLocaleString("en-US")}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-gray-200 pt-1 font-semibold text-gray-900">
              <span>Net Payable</span>
              <span className="font-mono">
                Rs. {netPayable.toLocaleString("en-US")}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={addCharge}
          className="h-7 gap-1 text-xs"
        >
          <Plus className="h-3 w-3" />
          Add Fee
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={addDiscount}
          className="h-7 gap-1 border-emerald-200 text-xs text-emerald-700 hover:bg-emerald-50"
        >
          <Plus className="h-3 w-3" />
          Add Discount
        </Button>
      </div>

      <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
        <p className="text-xs font-semibold text-indigo-700">
          Initial Payment (Optional)
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-gray-700">
              Amount (Rs.)
            </Label>
            <Input
              type="number"
              min={0}
              value={data.initialPaymentAmount}
              onChange={(event) =>
                onChange({ initialPaymentAmount: event.target.value })
              }
              placeholder="0"
              className="h-9 text-sm"
            />
            {initialPayment > 0 && netPayable > 0 && (
              <p className="text-[11px] text-indigo-600">
                Remaining: Rs.{" "}
                {Math.max(0, netPayable - initialPayment).toLocaleString(
                  "en-US",
                )}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-gray-700">
              Payment Method
            </Label>
            <Select
              value={data.initialPaymentMethod}
              onValueChange={(value: FormData["initialPaymentMethod"]) =>
                onChange({ initialPaymentMethod: value })
              }
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAY_METHODS.map((method) => (
                  <SelectItem key={method.value} value={method.value}>
                    {method.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
}

function Step3({
  student,
  data,
  scholarshipLines,
}: {
  student: AdmissionCandidate;
  data: FormData;
  scholarshipLines: FeeLineItem[];
}) {
  const { data: batchesData } = useBatches({ isActive: true });
  const totalFee = sumAmounts(data.feeLines) + sumAmounts(data.customCharges);
  const totalDiscount = sumAmounts(data.discounts) + sumAmounts(scholarshipLines);
  const netPayable = Math.max(0, totalFee - totalDiscount);
  const initialPayment = parseFloat(data.initialPaymentAmount) || 0;

  const Row = ({ label, value }: { label: string; value: string }) => (
    <div className="flex justify-between border-b border-gray-50 py-1.5 text-sm last:border-0">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-900">{value}</span>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="space-y-0 rounded-xl border border-gray-100 bg-white p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Student Details
        </p>
        <Row label="Name" value={student.fullname} />
        <Row label="Phone" value={student.phone} />
        {student.email && <Row label="Email" value={student.email} />}
        <Row label="Username" value={student.username} />
      </div>

      <div className="space-y-0 rounded-xl border border-gray-100 bg-white p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Academic Details
        </p>
        <Row label="Academic Year" value={data.academicYear} />
        <Row
          label="Batch"
          value={
            (batchesData?.batches ?? []).find(
              (batch) => batch._id === data.batchId,
            )?.name || "-"
          }
        />
        <Row label="Admission Date" value={formatBs(data.admissionDate)} />
      </div>

      <div className="space-y-0 rounded-xl border border-gray-100 bg-white p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Fee Summary
        </p>
        {[...data.feeLines, ...data.customCharges].map((line, index) => (
          <Row
            key={`${line.label}-${index}`}
            label={line.label}
            value={`Rs. ${line.amount.toLocaleString("en-US")}`}
          />
        ))}
        {[...scholarshipLines, ...data.discounts].map((line, index) => (
          <Row
            key={`discount-${index}`}
            label={`(-) ${line.label}`}
            value={`Rs. ${line.amount.toLocaleString("en-US")}`}
          />
        ))}
        <div className="mt-1 flex justify-between border-t border-gray-100 pt-2 font-semibold">
          <span>Net Payable</span>
          <span>Rs. {netPayable.toLocaleString("en-US")}</span>
        </div>
        {initialPayment > 0 && (
          <div className="flex justify-between pt-1 text-sm text-emerald-700">
            <span>Initial Payment ({data.initialPaymentMethod})</span>
            <span>Rs. {initialPayment.toLocaleString("en-US")}</span>
          </div>
        )}
        <div className="mt-1 flex justify-between border-t border-gray-100 pt-1 font-bold text-indigo-700">
          <span>Remaining</span>
          <span>
            Rs.{" "}
            {Math.max(0, netPayable - initialPayment).toLocaleString("en-US")}
          </span>
        </div>
      </div>
    </div>
  );
}

function buildAdmissionReceiptHtml(params: {
  receipt: ReceiptData;
  studentName: string;
  admissionNo: string;
  feeLines: FeeLineItem[];
  customCharges: FeeLineItem[];
  discounts: FeeLineItem[];
}): string {
  const { receipt, studentName, admissionNo, feeLines, customCharges, discounts } = params;
  const s = receipt.schoolSnapshot;
  const allCharges = [...feeLines, ...customCharges].filter((l) => l.amount > 0);
  const totalCharges = allCharges.reduce((sum, l) => sum + l.amount, 0);
  const totalDiscounts = discounts.filter((l) => l.amount > 0).reduce((sum, l) => sum + l.amount, 0);
  const netPayable = Math.max(0, totalCharges - totalDiscounts);

  const chargeRows = allCharges
    .map((l) => `<tr><td>${l.label}</td><td class="r">Rs.${l.amount.toLocaleString()}</td></tr>`)
    .join("");
  const discountRows = discounts
    .filter((l) => l.amount > 0)
    .map((l) => `<tr><td>(-) ${l.label}</td><td class="r" style="color:#166534">-Rs.${l.amount.toLocaleString()}</td></tr>`)
    .join("");

  const copyHtml = (label: string) => `
<div class="copy">
  <div class="copy-label">${label}</div>
  <div class="c">
    ${renderSchoolIdentityHtml(s, escapeHtml, { layout: "stacked", logoHeight: "12mm", prefixSize: "9px" })}
    ${s.address ? `<div>${s.address}</div>` : ""}
    ${s.phone ? `<div>Ph: ${s.phone}</div>` : ""}
    ${s.email ? `<div>${s.email}</div>` : ""}
  </div>
  <div class="solid"></div>
  <div class="c b" style="font-size:11px;letter-spacing:1px">FEE RECEIPT</div>
  <div class="dash"></div>
  <table>
    <tr><td>Receipt No.</td><td class="r b">${receipt.receiptNo}</td></tr>
    <tr><td>Date (BS)</td><td class="r">${formatBs(receipt.paymentDate)}</td></tr>
    <tr><td>Student</td><td class="r">${studentName}</td></tr>
    <tr><td>Adm. No.</td><td class="r">${admissionNo}</td></tr>
    <tr><td>Method</td><td class="r">${receipt.paymentMethod.replace(/_/g, " ").toUpperCase()}</td></tr>
  </table>
  <div class="dash"></div>
  <table>
    ${chargeRows}
    ${discountRows}
  </table>
  <div class="dash"></div>
  <table>
    <tr><td>Total Charges</td><td class="r">Rs.${totalCharges.toLocaleString()}</td></tr>
    ${totalDiscounts > 0 ? `<tr><td>(-) Discounts</td><td class="r">Rs.${totalDiscounts.toLocaleString()}</td></tr>` : ""}
    <tr><td>Net Payable</td><td class="r">Rs.${netPayable.toLocaleString()}</td></tr>
    <tr class="tf"><td>Amount Paid</td><td class="r">Rs.${receipt.amountPaid.toLocaleString()}</td></tr>
    <tr><td>Balance Due</td><td class="r ${receipt.closingBalance > 0 ? "" : "cl"}">${receipt.closingBalance > 0 ? `Rs.${receipt.closingBalance.toLocaleString()}` : "CLEARED"}</td></tr>
  </table>
  <div class="solid"></div>
  <div class="foot c">${s.receiptFooter || "Thank you for your payment."}</div>
</div>`;

  return [
    `<!DOCTYPE html><html><head><title>${receipt.receiptNo}</title>`,
    `<style>`,
    `@page{size:A5;margin:8mm 10mm;}`,
    `*{margin:0;padding:0;box-sizing:border-box;}`,
    `body{font-family:'Courier New',monospace;font-size:10px;color:#000;}`,
    `.copy{page-break-after:always;padding-bottom:4mm;}`,
    `.copy:last-child{page-break-after:avoid;}`,
    `.copy-label{text-align:right;font-size:8px;color:#555;letter-spacing:1px;margin-bottom:3px;text-transform:uppercase;}`,
    `.c{text-align:center;} .b{font-weight:bold;} .copy h1{font-size:13px;font-weight:bold;}`,
    `.dash{border-top:1px dashed #000;margin:4px 0;} .solid{border-top:2px solid #000;margin:4px 0;}`,
    `table{width:100%;} td{padding:1.5px 2px;} .r{text-align:right;}`,
    `.tf td{font-weight:bold;border-top:1px solid #000;padding-top:3px;}`,
    `.cl{color:#166534;} .foot{font-size:9px;color:#555;margin-top:5px;}`,
    `</style></head><body>`,
    copyHtml("SCHOOL COPY"),
    copyHtml("STUDENT COPY"),
    `</body></html>`,
  ].join("");
}

function ReceiptModal({
  receipt,
  studentName,
  admissionNo,
  feeLines,
  customCharges,
  discounts,
  onClose,
}: {
  receipt: ReceiptData;
  studentName: string;
  admissionNo: string;
  feeLines: FeeLineItem[];
  customCharges: FeeLineItem[];
  discounts: FeeLineItem[];
  onClose: () => void;
}) {
  const allCharges = [...feeLines, ...customCharges].filter((l) => l.amount > 0);
  const totalCharges = allCharges.reduce((sum, l) => sum + l.amount, 0);
  const totalDiscounts = discounts.filter((l) => l.amount > 0).reduce((sum, l) => sum + l.amount, 0);
  const netPayable = Math.max(0, totalCharges - totalDiscounts);
  const s = receipt.schoolSnapshot;

  const handlePrint = () => {
    const html = buildAdmissionReceiptHtml({ receipt, studentName, admissionNo, feeLines, customCharges, discounts });
    const w = window.open("", "_blank", "width=480,height=700");
    if (w) {
      w.document.write(html);
      w.document.close();
      void printWindowWhenReady(w);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <p className="font-semibold text-gray-900 text-sm">Payment Receipt</p>
            <p className="text-xs text-gray-400 font-mono mt-0.5">{receipt.receiptNo}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
          >
            ×
          </button>
        </div>

        {/* Receipt preview */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* School info */}
          <div className="text-center border-b border-gray-100 pb-3">
            {s.schoolNamePrefix && <p className="text-xs font-semibold text-gray-700">{s.schoolNamePrefix}</p>}
            <p className="font-bold text-gray-900">{s.schoolName}</p>
            {s.address && <p className="text-xs text-gray-500">{s.address}</p>}
            {s.phone && <p className="text-xs text-gray-500">Ph: {s.phone}</p>}
          </div>

          {/* Details */}
          <div className="space-y-1.5 text-sm">
            {[
              ["Date (BS)", formatBs(receipt.paymentDate)],
              ["Student", studentName],
              ["Adm. No.", admissionNo],
              ["Method", receipt.paymentMethod.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2">
                <span className="text-gray-500">{label}</span>
                <span className="font-medium text-gray-900 text-right">{value}</span>
              </div>
            ))}
          </div>

          {/* Fee breakdown */}
          <div className="border-t border-dashed border-gray-200 pt-3 space-y-1">
            {allCharges.map((l, i) => (
              <div key={i} className="flex justify-between text-xs">
                <span className="text-gray-600">{l.label}</span>
                <span className="font-mono">Rs.{l.amount.toLocaleString()}</span>
              </div>
            ))}
            {discounts.filter((l) => l.amount > 0).map((l, i) => (
              <div key={`d-${i}`} className="flex justify-between text-xs text-emerald-700">
                <span>(-) {l.label}</span>
                <span className="font-mono">-Rs.{l.amount.toLocaleString()}</span>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="border-t border-gray-200 pt-2 space-y-1 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Net Payable</span>
              <span className="font-mono">Rs.{netPayable.toLocaleString()}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-900">
              <span>Amount Paid</span>
              <span className="font-mono text-emerald-700">Rs.{receipt.amountPaid.toLocaleString()}</span>
            </div>
            <div className={`flex justify-between font-semibold ${receipt.closingBalance > 0 ? "text-amber-700" : "text-emerald-700"}`}>
              <span>Balance Due</span>
              <span className="font-mono">{receipt.closingBalance > 0 ? `Rs.${receipt.closingBalance.toLocaleString()}` : "Cleared"}</span>
            </div>
          </div>

          {s.receiptFooter && (
            <p className="text-center text-xs text-gray-400 border-t border-gray-100 pt-2">{s.receiptFooter}</p>
          )}

          <p className="text-center text-[11px] text-indigo-500 font-medium">
            Printing 2 copies — School & Student
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3 px-5 py-4 border-t border-gray-100">
          <Button variant="outline" onClick={onClose} className="flex-1 h-9 text-sm">
            Close
          </Button>
          <Button
            onClick={handlePrint}
            className="flex-1 h-9 text-sm bg-indigo-600 hover:bg-indigo-700 text-white gap-2"
          >
            <Printer className="h-4 w-4" />
            Print (A5 × 2)
          </Button>
        </div>
      </div>
    </div>
  );
}

function SuccessBanner({
  result,
  feeLines,
  customCharges,
  discounts,
  onReset,
  onDone,
  onShowReceipt,
}: {
  result: AdmissionCreateResponse;
  feeLines: FeeLineItem[];
  customCharges: FeeLineItem[];
  discounts: FeeLineItem[];
  onReset: () => void;
  onDone?: (studentId: string) => void;
  onShowReceipt?: () => void;
}) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    });
  };

  const CopyBtn = ({ text, field }: { text: string; field: string }) => (
    <button
      type="button"
      onClick={() => copyToClipboard(text, field)}
      className="ml-2 text-indigo-500 transition-colors hover:text-indigo-700"
    >
      {copiedField === field ? (
        <Check className="h-3.5 w-3.5 text-emerald-500" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
        <CheckCircle className="mx-auto mb-2 h-10 w-10 text-emerald-500" />
        <h3 className="text-lg font-bold text-emerald-900">
          Admission Completed Successfully
        </h3>
        <p className="text-sm text-emerald-700">
          {result.student.fullname} has been admitted and the account is now
          active.
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-gray-100 bg-white p-4 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-gray-500">Admission No.</span>
          <span className="flex items-center font-mono font-bold text-indigo-700">
            {result.admission.admissionNo}
            <CopyBtn text={result.admission.admissionNo} field="admno" />
          </span>
        </div>
        {result.createdReceipt && (
          <div className="flex items-center justify-between">
            <span className="text-gray-500">Receipt No.</span>
            <span className="flex items-center font-mono font-medium">
              {result.createdReceipt.receiptNo}
              <CopyBtn text={result.createdReceipt.receiptNo} field="receipt" />
            </span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-gray-500">Username</span>
          <span className="flex items-center font-mono">
            {result.student.username}
            <CopyBtn text={result.student.username} field="user" />
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-gray-100 pt-1">
          <span className="text-gray-500">Outstanding Balance</span>
          <span
            className={`font-bold ${
              result.admission.currentBalance > 0
                ? "text-amber-600"
                : "text-emerald-600"
            }`}
          >
            Rs. {result.admission.currentBalance.toLocaleString("en-US")}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {result.createdReceipt && onShowReceipt && (
          <Button
            variant="outline"
            onClick={onShowReceipt}
            className="w-full gap-2 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
          >
            <Printer className="h-4 w-4" />
            Print Receipt
          </Button>
        )}
        <div className="flex gap-3">
          <Button variant="outline" onClick={onReset} className="flex-1">
            <Plus className="mr-2 h-4 w-4" />
            New Admission
          </Button>
          {onDone && (
            <Button
              onClick={() => onDone(result.student.id)}
              className="flex-1 bg-indigo-600 text-white hover:bg-indigo-700"
            >
              View Ledger
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdmissionWizard({
  onDone,
  initialCandidate,
}: {
  onDone?: (studentId: string) => void;
  initialCandidate?: AdmissionCandidate;
}) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(initialCandidate ? 1 : 0);
  const [selectedStudent, setSelectedStudent] =
    useState<AdmissionCandidate | null>(initialCandidate ?? null);
  const [form, setForm] = useState<FormData>(
    initialCandidate
      ? {
          ...EMPTY,
          academicYear: initialCandidate.academicYear || "",
          batchId: initialCandidate.batchId || "",
          classId: initialCandidate.classId || "",
          sectionId: initialCandidate.sectionId || "",
        }
      : EMPTY
  );
  const [result, setResult] = useState<AdmissionCreateResponse | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [feeSnapshot, setFeeSnapshot] = useState<Pick<FormData, "feeLines" | "customCharges" | "discounts">>(
    { feeLines: [], customCharges: [], discounts: [] }
  );
  const patch = (nextPatch: Partial<FormData>) =>
    setForm((current) => ({ ...current, ...nextPatch }));

  const handleSelectStudent = (student: AdmissionCandidate) => {
    setSelectedStudent(student);
    setForm((current) => ({
      ...current,
      academicYear: student.academicYear || "",
      batchId: student.batchId || "",
      classId: student.classId || "",
      sectionId: student.sectionId || "",
      feeLines: [],
      customCharges: [],
      discounts: [],
      initialPaymentAmount: "",
    }));
  };

  const scholarshipPreviewInput = useMemo<AdmissionScholarshipPreviewInput>(
    () => ({
      admissionDate: form.admissionDate || undefined,
      academicYear: form.academicYear || undefined,
      charges: submittedCharges(form),
      discounts: submittedDiscounts(form),
    }),
    [form],
  );
  const debouncedPreviewInput = useDebouncedValue(scholarshipPreviewInput, 400);
  const scholarshipPreview = useAdmissionScholarshipPreview(
    selectedStudent?._id,
    debouncedPreviewInput,
    debouncedPreviewInput.charges.length > 0,
  );
  const scholarshipLines = scholarshipPreview.data ?? EMPTY_LINES;

  const { mutate, isPending } = useMutation({
    mutationFn: () => {
      if (!selectedStudent) {
        throw new Error("Please select a student first");
      }

      setFeeSnapshot({
        feeLines: form.feeLines,
        customCharges: form.customCharges,
        discounts: submittedDiscounts(form),
      });

      return accountingApi.createAdmission({
        studentMode: "existing",
        existingStudentId: selectedStudent._id,
        classId: form.classId,
        sectionId: form.sectionId || undefined,
        batchId: form.batchId,
        academicYear: form.academicYear,
        admissionDate: form.admissionDate || undefined,
        admissionFee: form.feeLines.find((item) => item.headKey === "admission")
          ?.amount,
        additionalCharges: submittedCharges(form)
          .filter((item) => item.headKey !== "admission")
          .map((item) => ({
            headKey: item.headKey,
            label: item.label,
            amount: item.amount,
          })),
        // Manual discounts only; the server adds scholarship discounts.
        discounts: submittedDiscounts(form).map((item) => ({
          headKey: item.headKey,
          label: item.label,
          amount: item.amount,
        })),
        initialPaymentAmount:
          parseFloat(form.initialPaymentAmount) || undefined,
        initialPaymentMethod:
          parseFloat(form.initialPaymentAmount) > 0
            ? form.initialPaymentMethod
            : undefined,
      });
    },
    onSuccess: (response) => {
      setFeeSnapshot((snapshot) => ({
        ...snapshot,
        discounts: [...(response.scholarshipDiscounts ?? []), ...snapshot.discounts],
      }));
      setResult(response);
      if (response.createdReceipt) {
        setShowReceiptModal(true);
      }
      queryClient.invalidateQueries({ queryKey: ["accounting", "students"] });
      queryClient.invalidateQueries({
        queryKey: ["accounting", "admission-candidates"],
      });
      queryClient.invalidateQueries({ queryKey: ["student-records"] });
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create admission");
    },
  });

  const canNext = useMemo(() => {
    if (step === 0) {
      return Boolean(selectedStudent);
    }
    if (step === 1) {
      return Boolean(form.classId && form.academicYear && form.batchId);
    }
    return true;
  }, [form.academicYear, form.batchId, form.classId, selectedStudent, step]);

  const resetWizard = () => {
    setStep(initialCandidate ? 1 : 0);
    setSelectedStudent(initialCandidate ?? null);
    setForm(
      initialCandidate
        ? {
            ...EMPTY,
            academicYear: initialCandidate.academicYear || "",
            batchId: initialCandidate.batchId || "",
            classId: initialCandidate.classId || "",
            sectionId: initialCandidate.sectionId || "",
          }
        : EMPTY
    );
    setResult(null);
    setShowReceiptModal(false);
    setFeeSnapshot({ feeLines: [], customCharges: [], discounts: [] });
  };

  if (result) {
    return (
      <div className="max-w-lg">
        {showReceiptModal && result.createdReceipt && (
          <ReceiptModal
            receipt={result.createdReceipt}
            studentName={result.student.fullname}
            admissionNo={result.admission.admissionNo}
            feeLines={feeSnapshot.feeLines}
            customCharges={feeSnapshot.customCharges}
            discounts={feeSnapshot.discounts}
            onClose={() => setShowReceiptModal(false)}
          />
        )}
        <SuccessBanner
          result={result}
          feeLines={feeSnapshot.feeLines}
          customCharges={feeSnapshot.customCharges}
          discounts={feeSnapshot.discounts}
          onReset={resetWizard}
          onDone={onDone}
          onShowReceipt={result.createdReceipt ? () => setShowReceiptModal(true) : undefined}
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <StepBar current={step} />
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        {step === 0 && (
          <Step1
            selectedStudent={selectedStudent}
            onSelect={handleSelectStudent}
          />
        )}
        {step === 1 && (
          <Step2
            data={form}
            onChange={patch}
            scholarshipLines={scholarshipLines}
            isScholarshipLoading={scholarshipPreview.isFetching}
          />
        )}
        {step === 2 && selectedStudent && (
          <Step3 student={selectedStudent} data={form} scholarshipLines={scholarshipLines} />
        )}
      </div>
      <div className="mt-4 flex justify-between">
        <Button
          variant="outline"
          onClick={() => setStep((current) => current - 1)}
          disabled={step === 0}
          className="gap-1"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>
        {step < 2 ? (
          <Button
            onClick={() => setStep((current) => current + 1)}
            disabled={!canNext}
            className="gap-1 bg-indigo-600 text-white hover:bg-indigo-700"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            onClick={() => mutate()}
            disabled={isPending || !selectedStudent}
            className="gap-1 bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating admission...
              </>
            ) : (
              <>
                Confirm Admission
                <CheckCircle className="h-4 w-4" />
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
