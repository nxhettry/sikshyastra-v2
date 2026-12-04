"use client";

import { useMemo, useState } from "react";
import {
  BadgeDollarSign,
  BookOpen,
  FileText,
  GraduationCap,
  Loader2,
  Plus,
  Printer,
  Receipt,
  Save,
  Search,
  Users,
  Wallet,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { bsSuffix } from "@/lib/bs-format";
import { invoicePeriodText } from "@/lib/billing-period";

import { useAuth } from "@/hooks/useAuth";
import { useFeeHeadOptions } from "@/hooks/useFeeHeads";
import { classApi } from "@/service/class/api";
import {
  accountingApi,
  type AdmissionInput,
  type CollectionRecordResponse,
  type CollectionInput,
  type FeeHeadKey,
  type FeeRuleRecord,
  type FeeRuleInput,
  type ProFormaInvoiceData,
  type ReceiptPaymentMethod,
  type SchoolProfileInput,
  type StudentAccountDetails,
} from "@/service/accounting/api";
import { formatBsMonthLabel } from "@/app/admin/accounting/lib/bs-format";
import { formatClassLabel } from "@/lib/class-label";
import { PrintPreviewDialog } from "@/components/printing/PrintPreviewDialog";
import { mapReceiptToFeeBillData } from "@/lib/printing";
import type { FeeBillData } from "@/lib/printing/types";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { FileUpload } from "@/components/ui/file-upload";
import { renderSchoolIdentityHtml } from "@/lib/school-name";
import { DualDateInput } from "@/components/DualDateInput";
import { GradingScaleEditor } from "@/app/admin/_components/exam/GradingScaleEditor";
import { printWindowWhenReady } from "@/lib/print-when-ready";

interface ClassOption {
  _id: string;
  name: string;
  grade: string;
  academicYear: string;
  batchId?: string | { _id: string; name?: string } | null;
  parentClass?: string | { _id: string; name?: string } | null;
}

interface RuleHeadDraft {
  headKey: FeeHeadKey;
  label: string;
  defaultAmount: string;
  isOptional: boolean;
}

interface ChargeLineDraft {
  headKey: FeeHeadKey;
  label: string;
  amount: string;
}

interface DocumentDraft {
  name: string;
  url: string;
  type?: string;
  size?: number;
}

interface HybridOption {
  value: string;
  label: string;
  keywords?: string;
}

/** Catalog fee heads as HybridSelect options. */
function useFeeHeadHybridOptions(): HybridOption[] {
  const { options } = useFeeHeadOptions();
  return useMemo(() => options.map((o) => ({ value: o.key, label: o.label })), [options]);
}

const paymentMethodOptions: { value: ReceiptPaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "card", label: "Card" },
  { value: "upi", label: "UPI" },
  { value: "online", label: "Online" },
  { value: "other", label: "Other" },
];

const paymentMethodHybridOptions: HybridOption[] = paymentMethodOptions.map(
  (option) => ({
    value: option.value,
    label: option.label,
  }),
);

const paymentMethodLabels: Record<ReceiptPaymentMethod, string> = {
  cash: "Cash",
  bank_transfer: "Bank Transfer",
  card: "Card",
  upi: "UPI",
  online: "Online",
  other: "Other",
};

const toAmount = (value: string | number | undefined) => {
  const numeric = typeof value === "number" ? value : Number(value || 0);
  if (Number.isNaN(numeric) || numeric < 0) return 0;
  return Math.round((numeric + Number.EPSILON) * 100) / 100;
};

const currency = (value: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "NPR",
    minimumFractionDigits: 2,
  }).format(value || 0);
};

const toDateInput = (value: Date) => {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const currentAcademicYear = () => {
  const now = new Date();
  const year = now.getFullYear();
  return `${year}-${year + 1}`;
};

const getParentClassId = (parentClass: ClassOption["parentClass"]) => {
  if (!parentClass) return null;
  if (typeof parentClass === "string") return parentClass;
  return parentClass._id;
};

const getBatchId = (batch: ClassOption["batchId"]) => {
  if (!batch) return null;
  if (typeof batch === "string") return batch;
  return batch._id;
};

const createRuleHead = (): RuleHeadDraft => ({
  headKey: "tuition",
  label: "",
  defaultAmount: "",
  isOptional: false,
});

const createLine = (headKey: FeeHeadKey = "tuition"): ChargeLineDraft => ({
  headKey,
  label: "",
  amount: "",
});

const escapeHtml = (value: string | undefined) => {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

function buildProFormaHtml(
  invoices: import("@/service/accounting/api").ProFormaInvoiceData[],
): string {
  const currencyFmt = (v: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "NPR",
      minimumFractionDigits: 2,
    }).format(v || 0);

  const monthLabel = (billingMonth: string) => formatBsMonthLabel(billingMonth);

  const pages = invoices
    .map((inv) => {
      const chargeRows = inv.currentCharges
        .map(
          (l) =>
            `<tr><td>${escapeHtml(l.label)}</td><td class="right">${escapeHtml(currencyFmt(l.amount))}</td></tr>`,
        )
        .join("");
      const discountRows = inv.currentDiscounts
        .map(
          (l) =>
            `<tr><td>${escapeHtml(l.label)} (Discount)</td><td class="right red">(${escapeHtml(currencyFmt(l.amount))})</td></tr>`,
        )
        .join("");
      const paymentRows = inv.currentPayments
        .map(
          (l) =>
            `<tr><td>Payment Received</td><td class="right red">(${escapeHtml(currencyFmt(l.amount))})</td></tr>`,
        )
        .join("");

      return `
<div class="page">
  <div class="header">
    <div>
      ${renderSchoolIdentityHtml(inv.school, escapeHtml)}
      <p class="muted">${escapeHtml(inv.school.address)}${inv.school.phone ? ` | ${escapeHtml(inv.school.phone)}` : ""}${inv.school.email ? ` | ${escapeHtml(inv.school.email)}` : ""}</p>
      ${inv.school.pan ? `<p class="muted">PAN: ${escapeHtml(inv.school.pan)}${inv.school.registrationNo ? ` | Reg: ${escapeHtml(inv.school.registrationNo)}` : ""}</p>` : ""}
    </div>
    <div class="bill-label">
      <strong>FEE BILL</strong><br/>
      <span class="muted">${escapeHtml(invoicePeriodText(inv, monthLabel))}</span>
    </div>
  </div>

  <div class="grid">
    <div class="box">
      <div class="box-label">Student</div>
      <div class="box-val">${escapeHtml(inv.student.fullname)}</div>
      <div class="box-sub">
        Class: ${escapeHtml(formatClassLabel(inv.student.className, inv.student.sectionName))}
        ${inv.student.rollNumber ? ` &nbsp;|&nbsp; Roll: ${escapeHtml(inv.student.rollNumber)}` : ""}
      </div>
      <div class="box-sub">Adm. No: ${escapeHtml(inv.student.admissionNo)}</div>
    </div>
    <div class="box">
      <div class="box-label">Guardian</div>
      <div class="box-val">${escapeHtml(inv.student.guardianName) || "—"}</div>
      ${inv.student.guardianPhone ? `<div class="box-sub">Phone: ${escapeHtml(inv.student.guardianPhone)}</div>` : ""}
    </div>
  </div>

  <table>
    <thead><tr><th>Description</th><th class="right">Amount (NPR)</th></tr></thead>
    <tbody>
      <tr class="section-row"><td colspan="2">Previous Balance</td></tr>
      <tr><td>Arrears brought forward</td><td class="right ${inv.previousArrears > 0 ? "bold" : ""}">${escapeHtml(currencyFmt(inv.previousArrears))}</td></tr>
      ${inv.currentCharges.length > 0 ? `<tr class="section-row"><td colspan="2">Current Month Charges</td></tr>${chargeRows}` : ""}
      ${inv.currentDiscounts.length > 0 || inv.currentPayments.length > 0 ? `<tr class="section-row"><td colspan="2">Deductions This Month</td></tr>${discountRows}${paymentRows}` : ""}
    </tbody>
    <tfoot>
      <tr class="total-row">
        <td><strong>Total Payable</strong></td>
        <td class="right"><strong>${escapeHtml(currencyFmt(inv.totalPayable))}</strong></td>
      </tr>
    </tfoot>
  </table>

  <p class="footer">Please pay at the school accounts office. Thank you.</p>
</div>`;
    })
    .join('<div class="page-break"></div>');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>Fee Bill</title>
  <style>
    @page { size: A4; margin: 18mm 16mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, sans-serif; font-size: 13px; color: #111; margin: 0; }
    .page { padding: 0; }
    .page-break { page-break-after: always; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #222; padding-bottom: 10px; margin-bottom: 14px; }
    .header h1 { font-size: 18px; margin: 0 0 3px; }
    .bill-label { text-align: right; font-size: 15px; }
    .muted { color: #555; font-size: 11px; margin: 2px 0; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
    .box { border: 1px solid #ddd; padding: 10px; border-radius: 4px; }
    .box-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #888; margin-bottom: 3px; }
    .box-val { font-weight: 600; font-size: 14px; }
    .box-sub { font-size: 11px; color: #555; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th, td { padding: 7px 9px; border: 1px solid #ddd; }
    th { background: #f5f5f5; font-size: 11px; text-transform: uppercase; }
    .section-row td { background: #f9f9f9; font-weight: 600; font-size: 11px; color: #555; padding: 5px 9px; }
    .right { text-align: right; }
    .red { color: #c0392b; }
    .bold { font-weight: 700; }
    .total-row td { background: #eef; font-size: 14px; border-top: 2px solid #222; }
    .footer { font-size: 11px; color: #777; margin-top: 10px; text-align: center; }
    @media print { .page-break { page-break-after: always; height: 0; } }
  </style>
</head>
<body>${pages}</body>
</html>`;
}

function openProFormaWindow(
  invoices: import("@/service/accounting/api").ProFormaInvoiceData[],
) {
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) return;
  const html = buildProFormaHtml(invoices);
  win.document.open();
  win.document.write(html);
  win.document.close();
  void printWindowWhenReady(win);
}

const formatDate = (value: string | Date | undefined) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return `${format(date, "dd MMM yyyy")}${bsSuffix(date)}`;
};

const formatBytes = (bytes = 0) => {
  if (bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

interface HybridSelectProps {
  value?: string;
  onValueChange: (value: string) => void;
  options: HybridOption[];
  placeholder: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  className?: string;
}

function HybridSelect({
  value,
  onValueChange,
  options,
  placeholder,
  searchPlaceholder = "Search...",
  emptyMessage = "No matching options",
  className,
}: HybridSelectProps) {
  const [query, setQuery] = useState("");

  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return options;
    }

    return options.filter((option) =>
      `${option.label} ${option.keywords || ""}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [options, query]);

  return (
    <Select
      value={value}
      onValueChange={(nextValue) => {
        onValueChange(nextValue);
        setQuery("");
      }}
    >
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <div className="px-2 pb-2">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => event.stopPropagation()}
            placeholder={searchPlaceholder}
            className="h-8"
          />
        </div>
        {filteredOptions.length === 0 ? (
          <div className="px-2 py-2 text-xs text-gray-500">{emptyMessage}</div>
        ) : (
          filteredOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );
}

interface LineEditorProps {
  title: string;
  lines: ChargeLineDraft[];
  onChange: (nextLines: ChargeLineDraft[]) => void;
  emptyLabel: string;
  defaultHead?: FeeHeadKey;
}

function LineEditor({
  title,
  lines,
  onChange,
  emptyLabel,
  defaultHead = "tuition",
}: LineEditorProps) {
  const feeHeadHybridOptions = useFeeHeadHybridOptions();
  const updateLine = (
    index: number,
    key: keyof ChargeLineDraft,
    value: string,
  ) => {
    onChange(
      lines.map((line, lineIndex) =>
        lineIndex === index ? { ...line, [key]: value } : line,
      ),
    );
  };

  const addLine = () => {
    onChange([...lines, createLine(defaultHead)]);
  };

  const removeLine = (index: number) => {
    onChange(lines.filter((_, lineIndex) => lineIndex !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
          {title}
        </h4>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8"
          onClick={addLine}
        >
          <Plus className="h-3.5 w-3.5 mr-1" />
          Add
        </Button>
      </div>

      {lines.length === 0 ? (
        <div className="rounded-md border border-dashed p-3 text-sm text-gray-500">
          {emptyLabel}
        </div>
      ) : (
        <div className="space-y-2">
          {lines.map((line, index) => (
            <div
              key={`${title}-${index}`}
              className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-md border p-2"
            >
              <HybridSelect
                value={line.headKey}
                onValueChange={(value) =>
                  updateLine(index, "headKey", value as FeeHeadKey)
                }
                options={feeHeadHybridOptions}
                placeholder="Head"
                searchPlaceholder="Search head..."
                className="md:col-span-3"
              />

              <Input
                className="md:col-span-5"
                value={line.label}
                onChange={(event) =>
                  updateLine(index, "label", event.target.value)
                }
                placeholder="Label"
              />

              <Input
                type="number"
                min={0}
                step="0.01"
                className="md:col-span-3"
                value={line.amount}
                onChange={(event) =>
                  updateLine(index, "amount", event.target.value)
                }
                placeholder="Amount"
              />

              <Button
                type="button"
                variant="ghost"
                className="md:col-span-1 h-10"
                onClick={() => removeLine(index)}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AccountingManagement() {
  const { user } = useAuth();
  const feeHeadHybridOptions = useFeeHeadHybridOptions();
  const queryClient = useQueryClient();

  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [printFeeBillData, setPrintFeeBillData] = useState<FeeBillData | null>(null);

  const [ruleForm, setRuleForm] = useState<{
    ruleId?: string;
    classId: string;
    sectionId: string;
    academicYear: string;
    admissionFee: string;
    isActive: boolean;
    heads: RuleHeadDraft[];
  }>({
    classId: "",
    sectionId: "",
    academicYear: currentAcademicYear(),
    admissionFee: "",
    isActive: true,
    heads: [createRuleHead()],
  });

  const [admissionForm, setAdmissionForm] = useState<{
    studentMode: "existing" | "new";
    existingStudentId: string;
    newStudent: {
      fullname: string;
      phone: string;
      email: string;
      address: string;
      password: string;
    };
    classId: string;
    sectionId: string;
    academicYear: string;
    admissionDate: string;
    admissionFee: string;
    additionalCharges: ChargeLineDraft[];
    discounts: ChargeLineDraft[];
    initialPaymentAmount: string;
    initialPaymentMethod: ReceiptPaymentMethod;
    notes: string;
    documents: DocumentDraft[];
  }>({
    studentMode: "existing",
    existingStudentId: "",
    newStudent: {
      fullname: "",
      phone: "",
      email: "",
      address: "",
      password: "",
    },
    classId: "",
    sectionId: "",
    academicYear: currentAcademicYear(),
    admissionDate: toDateInput(new Date()),
    admissionFee: "",
    additionalCharges: [createLine("uniform")],
    discounts: [createLine("other")],
    initialPaymentAmount: "",
    initialPaymentMethod: "cash",
    notes: "",
    documents: [],
  });

  const [collectionForm, setCollectionForm] = useState<{
    studentUserId: string;
    charges: ChargeLineDraft[];
    discountAmount: string;
    amountPaid: string;
    paymentMethod: ReceiptPaymentMethod;
    notes: string;
  }>({
    studentUserId: "",
    charges: [createLine("tuition")],
    discountAmount: "",
    amountPaid: "",
    paymentMethod: "cash",
    notes: "",
  });

  const [schoolDraft, setSchoolDraft] = useState<Partial<SchoolProfileInput>>(
    {},
  );

  const [isAdmissionFeeTouched, setIsAdmissionFeeTouched] = useState(false);
  const [isAdmissionChargesTouched, setIsAdmissionChargesTouched] =
    useState(false);
  const [collectionSuccessOpen, setCollectionSuccessOpen] = useState(false);
  const [collectionSuccessReceiptNo, setCollectionSuccessReceiptNo] =
    useState("");
  const [collectionSuccessAmountPaid, setCollectionSuccessAmountPaid] =
    useState(0);
  const [
    collectionSuccessPrintableReceipt,
    setCollectionSuccessPrintableReceipt,
  ] = useState<StudentAccountDetails["receipts"][number] | null>(null);
  const [
    collectionSuccessPrintableAccount,
    setCollectionSuccessPrintableAccount,
  ] = useState<StudentAccountDetails | null>(null);
  const [collectionSuccessPreparingPrint, setCollectionSuccessPreparingPrint] =
    useState(false);

  const [billMonth, setBillMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [isBillPrinting, setIsBillPrinting] = useState(false);

  const permissionSet = useMemo(
    () => new Set(user?.permissions || []),
    [user?.permissions],
  );
  const isPrincipal = user?.role === "principal";

  const canManageFinance =
    isPrincipal ||
    permissionSet.has("fees:manage") ||
    permissionSet.has("ledger:manage") ||
    permissionSet.has("finance:manage");

  const canManageFeeStructure =
    isPrincipal ||
    permissionSet.has("fee_structure:manage") ||
    permissionSet.has("finance:manage");

  const canManageReceiptSettings =
    isPrincipal ||
    permissionSet.has("receipts:manage") ||
    permissionSet.has("finance:manage");

  const canUseAccounting =
    canManageFinance || canManageFeeStructure || canManageReceiptSettings;

  const classesQuery = useQuery<{ classes: ClassOption[] }>({
    queryKey: ["accounting", "classes"],
    queryFn: async () => {
      const response = await classApi.getAll({ isActive: true });
      return response as { classes: ClassOption[] };
    },
    staleTime: 10 * 60 * 1000,
  });

  const studentsQuery = useQuery({
    queryKey: ["accounting", "students", studentSearch],
    queryFn: () =>
      accountingApi.listStudents({
        search: studentSearch.trim() || undefined,
      }),
    enabled: canUseAccounting,
  });

  const feeRulesQuery = useQuery({
    queryKey: ["accounting", "fee-rules"],
    queryFn: () => accountingApi.getFeeRules(),
    enabled: canManageFeeStructure,
  });

  const schoolProfileQuery = useQuery({
    queryKey: ["accounting", "school-profile"],
    queryFn: () => accountingApi.getSchoolProfile(),
    enabled: canManageReceiptSettings || canManageFinance,
  });

  const resolvedRuleQuery = useQuery({
    queryKey: [
      "accounting",
      "resolved-rule",
      admissionForm.classId,
      admissionForm.sectionId,
      admissionForm.academicYear,
    ],
    queryFn: () =>
      accountingApi.resolveFeeRule({
        classId: admissionForm.classId,
        sectionId: admissionForm.sectionId || undefined,
        academicYear: admissionForm.academicYear,
      }),
    enabled: Boolean(
      canManageFinance && admissionForm.classId && admissionForm.academicYear,
    ),
  });

  const classes = useMemo(
    () => classesQuery.data?.classes ?? [],
    [classesQuery.data?.classes],
  );

  const mainClasses = useMemo(
    () =>
      classes.filter((classItem) => !getParentClassId(classItem.parentClass)),
    [classes],
  );

  const sectionsByClass = useMemo(() => {
    return classes.reduce<Record<string, ClassOption[]>>((acc, classItem) => {
      const parentId = getParentClassId(classItem.parentClass);
      if (!parentId) return acc;

      if (!acc[parentId]) {
        acc[parentId] = [];
      }

      acc[parentId].push(classItem);
      return acc;
    }, {});
  }, [classes]);

  const accounts = useMemo(
    () => studentsQuery.data?.accounts ?? [],
    [studentsQuery.data?.accounts],
  );

  const students = useMemo(
    () => studentsQuery.data?.students ?? [],
    [studentsQuery.data?.students],
  );

  const effectiveSelectedStudentId =
    selectedStudentId || accounts[0]?.student._id || "";

  const studentAccountQuery = useQuery({
    queryKey: ["accounting", "student-account", effectiveSelectedStudentId],
    queryFn: () => accountingApi.getStudentAccount(effectiveSelectedStudentId),
    enabled: Boolean(canManageFinance && effectiveSelectedStudentId),
  });

  const selectedAccount = useMemo(() => {
    if (!collectionForm.studentUserId) return null;

    return (
      accounts.find(
        (account) => account.student._id === collectionForm.studentUserId,
      ) || null
    );
  }, [accounts, collectionForm.studentUserId]);

  const admissionSections = sectionsByClass[admissionForm.classId] || [];
  const ruleSections = sectionsByClass[ruleForm.classId] || [];

  const parsedAdmissionDiscounts = useMemo(
    () =>
      admissionForm.discounts
        .map((line) => ({
          headKey: line.headKey,
          label: line.label.trim(),
          amount: toAmount(line.amount),
        }))
        .filter((line) => line.amount > 0 && line.label.length > 0),
    [admissionForm.discounts],
  );

  const parsedManualAdditionalCharges = useMemo(
    () =>
      admissionForm.additionalCharges
        .map((line) => ({
          headKey: line.headKey,
          label: line.label.trim(),
          amount: toAmount(line.amount),
        }))
        .filter((line) => line.amount > 0 && line.label.length > 0),
    [admissionForm.additionalCharges],
  );

  const autoRuleCharges = useMemo(
    () =>
      (resolvedRuleQuery.data?.heads || [])
        .filter((head) => head.defaultAmount > 0)
        .map((head) => ({
          headKey: head.headKey,
          label: head.label.trim(),
          amount: toAmount(head.defaultAmount),
        })),
    [resolvedRuleQuery.data?.heads],
  );

  const effectiveAdmissionCharges = useMemo(() => {
    if (
      !isAdmissionChargesTouched &&
      parsedManualAdditionalCharges.length === 0 &&
      autoRuleCharges.length > 0
    ) {
      return autoRuleCharges;
    }

    return parsedManualAdditionalCharges;
  }, [
    autoRuleCharges,
    isAdmissionChargesTouched,
    parsedManualAdditionalCharges,
  ]);

  const resolvedAdmissionFee = useMemo(() => {
    if (isAdmissionFeeTouched || admissionForm.admissionFee.trim()) {
      return admissionForm.admissionFee;
    }
    return String(resolvedRuleQuery.data?.admissionFee || "");
  }, [
    admissionForm.admissionFee,
    isAdmissionFeeTouched,
    resolvedRuleQuery.data?.admissionFee,
  ]);

  const admissionDiscountTotal = useMemo(
    () => parsedAdmissionDiscounts.reduce((sum, item) => sum + item.amount, 0),
    [parsedAdmissionDiscounts],
  );

  const admissionAdditionalTotal = useMemo(
    () => effectiveAdmissionCharges.reduce((sum, item) => sum + item.amount, 0),
    [effectiveAdmissionCharges],
  );

  const admissionPayable = useMemo(() => {
    const admissionFee = toAmount(resolvedAdmissionFee);
    return Math.max(
      0,
      admissionFee + admissionAdditionalTotal - admissionDiscountTotal,
    );
  }, [admissionAdditionalTotal, admissionDiscountTotal, resolvedAdmissionFee]);

  const admissionRemaining = useMemo(() => {
    const paid = toAmount(admissionForm.initialPaymentAmount);
    return Math.max(0, admissionPayable - paid);
  }, [admissionPayable, admissionForm.initialPaymentAmount]);

  const collectionChargeTotal = useMemo(
    () =>
      collectionForm.charges.reduce(
        (sum, item) => sum + toAmount(item.amount),
        0,
      ),
    [collectionForm.charges],
  );

  const collectionOpeningBalance = selectedAccount?.currentBalance || 0;

  const collectionPayable = useMemo(
    () =>
      Math.max(
        0,
        collectionOpeningBalance +
          collectionChargeTotal -
          toAmount(collectionForm.discountAmount),
      ),
    [
      collectionChargeTotal,
      collectionForm.discountAmount,
      collectionOpeningBalance,
    ],
  );

  const collectionClosing = useMemo(
    () => Math.max(0, collectionPayable - toAmount(collectionForm.amountPaid)),
    [collectionPayable, collectionForm.amountPaid],
  );

  const schoolForm = useMemo<SchoolProfileInput>(
    () => ({
      schoolName:
        schoolDraft.schoolName ?? schoolProfileQuery.data?.schoolName ?? "",
      schoolNamePrefix:
        schoolDraft.schoolNamePrefix ??
        schoolProfileQuery.data?.schoolNamePrefix ??
        "",
      address: schoolDraft.address ?? schoolProfileQuery.data?.address ?? "",
      phone: schoolDraft.phone ?? schoolProfileQuery.data?.phone ?? "",
      email: schoolDraft.email ?? schoolProfileQuery.data?.email ?? "",
      pan: schoolDraft.pan ?? schoolProfileQuery.data?.pan ?? "",
      registrationNo:
        schoolDraft.registrationNo ??
        schoolProfileQuery.data?.registrationNo ??
        "",
      logoUrl: schoolDraft.logoUrl ?? schoolProfileQuery.data?.logoUrl ?? "",
      receiptPrefix:
        schoolDraft.receiptPrefix ??
        schoolProfileQuery.data?.receiptPrefix ??
        "RCT",
      receiptFooter:
        schoolDraft.receiptFooter ??
        schoolProfileQuery.data?.receiptFooter ??
        "",
    }),
    [schoolDraft, schoolProfileQuery.data],
  );

  const handleAdmissionDocumentUpload = (
    url: string,
    name: string,
    size: number,
    type: string,
  ) => {
    setAdmissionForm((current) => {
      const alreadyExists = current.documents.some(
        (doc) => doc.url === url || doc.name === name,
      );

      if (alreadyExists) {
        return current;
      }

      return {
        ...current,
        documents: [
          ...current.documents,
          {
            name,
            url,
            type,
            size,
          },
        ],
      };
    });
  };

  const removeAdmissionDocument = (index: number) => {
    setAdmissionForm((current) => ({
      ...current,
      documents: current.documents.filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    }));
  };

  const createOrUpdateRuleMutation = useMutation({
    mutationFn: async () => {
      if (!ruleForm.classId) {
        throw new Error("Please select class before saving the fee rule");
      }

      const payload: FeeRuleInput = {
        classId: ruleForm.classId,
        sectionId: ruleForm.sectionId || undefined,
        academicYear: ruleForm.academicYear.trim() || undefined,
        admissionFee: toAmount(ruleForm.admissionFee),
        isActive: ruleForm.isActive,
        heads: ruleForm.heads
          .map((head) => ({
            headKey: head.headKey,
            label: head.label.trim(),
            defaultAmount: toAmount(head.defaultAmount),
            isOptional: head.isOptional,
          }))
          .filter((head) => head.label.length > 0),
      };

      if (ruleForm.ruleId) {
        return accountingApi.updateFeeRule(ruleForm.ruleId, payload);
      }

      return accountingApi.createFeeRule(payload);
    },
    onSuccess: async () => {
      toast.success(ruleForm.ruleId ? "Fee rule updated" : "Fee rule created");
      setRuleForm({
        classId: "",
        sectionId: "",
        academicYear: currentAcademicYear(),
        admissionFee: "",
        isActive: true,
        heads: [createRuleHead()],
      });
      await queryClient.invalidateQueries({
        queryKey: ["accounting", "fee-rules"],
      });
    },
    onError: (error) => {
      toast.error("Failed to save fee rule", {
        description:
          error instanceof Error ? error.message : "Please try again",
      });
    },
  });

  const createAdmissionMutation = useMutation({
    mutationFn: async () => {
      if (!admissionForm.classId) {
        throw new Error("Please select class for admission");
      }

      if (
        admissionForm.studentMode === "existing" &&
        !admissionForm.existingStudentId
      ) {
        throw new Error("Please select an existing student");
      }

      if (
        admissionForm.studentMode === "new" &&
        (!admissionForm.newStudent.fullname.trim() ||
          !admissionForm.newStudent.phone.trim() ||
          !admissionForm.newStudent.address.trim())
      ) {
        throw new Error("New student name, phone and address are required");
      }

      const selectedClass = classes.find(
        (classItem) => classItem._id === admissionForm.classId,
      );
      const resolvedBatchId = getBatchId(selectedClass?.batchId);
      if (!resolvedBatchId) {
        throw new Error("Selected class is not linked to a batch");
      }

      const payload: AdmissionInput = {
        studentMode: admissionForm.studentMode,
        existingStudentId:
          admissionForm.studentMode === "existing"
            ? admissionForm.existingStudentId
            : undefined,
        newStudent:
          admissionForm.studentMode === "new"
            ? {
                fullname: admissionForm.newStudent.fullname.trim(),
                phone: admissionForm.newStudent.phone.trim(),
                email: admissionForm.newStudent.email.trim() || undefined,
                address: admissionForm.newStudent.address.trim(),
                password: admissionForm.newStudent.password.trim() || undefined,
              }
            : undefined,
        classId: admissionForm.classId,
        sectionId: admissionForm.sectionId || undefined,
        batchId: resolvedBatchId,
        academicYear: admissionForm.academicYear.trim(),
        admissionDate: admissionForm.admissionDate,
        admissionFee: toAmount(resolvedAdmissionFee),
        additionalCharges: effectiveAdmissionCharges,
        discounts: parsedAdmissionDiscounts,
        initialPaymentAmount: toAmount(admissionForm.initialPaymentAmount),
        initialPaymentMethod: admissionForm.initialPaymentMethod,
        notes: admissionForm.notes.trim() || undefined,
        documents: admissionForm.documents
          .map((doc) => ({
            name: doc.name.trim(),
            url: doc.url.trim(),
            type: doc.type?.trim() || undefined,
          }))
          .filter((doc) => doc.name.length > 0 && doc.url.length > 0),
      };

      return accountingApi.createAdmission(payload);
    },
    onSuccess: async (response) => {
      const generatedPassword = response.generatedPassword;
      toast.success("Admission saved successfully", {
        description: generatedPassword
          ? `Auto-generated student password: ${generatedPassword}`
          : "Ledger and receipts were posted accurately.",
      });

      setAdmissionForm((current) => ({
        ...current,
        existingStudentId: "",
        newStudent: {
          fullname: "",
          phone: "",
          email: "",
          address: "",
          password: "",
        },
        sectionId: "",
        admissionFee: "",
        additionalCharges: [createLine("uniform")],
        discounts: [createLine("other")],
        initialPaymentAmount: "",
        notes: "",
        documents: [],
      }));
      setIsAdmissionFeeTouched(false);
      setIsAdmissionChargesTouched(false);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["accounting", "students"] }),
        queryClient.invalidateQueries({
          queryKey: ["accounting", "student-account"],
        }),
      ]);
    },
    onError: (error) => {
      toast.error("Admission failed", {
        description:
          error instanceof Error ? error.message : "Please try again",
      });
    },
  });

  const recordCollectionMutation = useMutation({
    mutationFn: async () => {
      if (!collectionForm.studentUserId) {
        throw new Error("Select student before recording collection");
      }

      const payload: CollectionInput = {
        studentUserId: collectionForm.studentUserId,
        charges: collectionForm.charges
          .map((line) => ({
            headKey: line.headKey,
            label: line.label.trim(),
            amount: toAmount(line.amount),
          }))
          .filter((line) => line.amount > 0 && line.label.length > 0),
        discountAmount: toAmount(collectionForm.discountAmount),
        amountPaid: toAmount(collectionForm.amountPaid),
        paymentMethod: collectionForm.paymentMethod,
        notes: collectionForm.notes.trim() || undefined,
      };

      return accountingApi.recordCollection(payload);
    },
    onSuccess: async (response: CollectionRecordResponse) => {
      const targetStudentUserId = collectionForm.studentUserId;
      const submittedAmount = toAmount(collectionForm.amountPaid);

      setCollectionSuccessOpen(true);
      setCollectionSuccessReceiptNo(response.createdReceipt?.receiptNo || "");
      setCollectionSuccessAmountPaid(
        response.createdReceipt?.amountPaid ?? submittedAmount,
      );
      setCollectionSuccessPrintableReceipt(null);
      setCollectionSuccessPrintableAccount(null);

      toast.success("Collection posted successfully");
      setCollectionForm((current) => ({
        ...current,
        charges: [createLine("tuition")],
        discountAmount: "",
        amountPaid: "",
        notes: "",
      }));

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["accounting", "students"] }),
        queryClient.invalidateQueries({
          queryKey: ["accounting", "student-account"],
        }),
      ]);

      if (!response.createdReceipt?._id || !targetStudentUserId) {
        return;
      }

      setCollectionSuccessPreparingPrint(true);
      try {
        const latestAccount =
          await accountingApi.getStudentAccount(targetStudentUserId);
        const matchedReceipt =
          latestAccount.receipts.find(
            (receipt) => receipt._id === response.createdReceipt?._id,
          ) || null;

        setCollectionSuccessPrintableAccount(latestAccount);
        setCollectionSuccessPrintableReceipt(matchedReceipt);
      } catch {
        toast.error("Receipt posted, but printable snapshot is still loading");
      } finally {
        setCollectionSuccessPreparingPrint(false);
      }
    },
    onError: (error) => {
      toast.error("Collection failed", {
        description:
          error instanceof Error ? error.message : "Please try again",
      });
    },
  });

  const saveSchoolProfileMutation = useMutation({
    mutationFn: async () => {
      if (!schoolForm.schoolName.trim()) {
        throw new Error("School name is required");
      }

      return accountingApi.updateSchoolProfile({
        schoolName: schoolForm.schoolName.trim(),
        schoolNamePrefix: schoolForm.schoolNamePrefix?.trim() || "",
        address: schoolForm.address?.trim() || "",
        phone: schoolForm.phone?.trim() || "",
        email: schoolForm.email?.trim() || "",
        pan: schoolForm.pan?.trim() || "",
        registrationNo: schoolForm.registrationNo?.trim() || "",
        logoUrl: schoolForm.logoUrl?.trim() || "",
        receiptPrefix: (schoolForm.receiptPrefix || "RCT").trim().toUpperCase(),
        receiptFooter: schoolForm.receiptFooter?.trim() || "",
      });
    },
    onSuccess: async () => {
      toast.success("School receipt settings updated");
      setSchoolDraft({});
      await queryClient.invalidateQueries({
        queryKey: ["accounting", "school-profile"],
      });
    },
    onError: (error) => {
      toast.error("Failed to update school settings", {
        description:
          error instanceof Error ? error.message : "Please try again",
      });
    },
  });

  const handleUseRule = (rule: {
    _id?: string;
    id?: string;
    classId?: { _id: string } | string;
    sectionId?: { _id: string } | string;
    academicYear?: string;
    admissionFee?: number;
    isActive?: boolean;
    heads?: {
      headKey: FeeHeadKey;
      label: string;
      defaultAmount: number;
      isOptional: boolean;
    }[];
  }) => {
    const classId =
      typeof rule.classId === "string" ? rule.classId : rule.classId?._id || "";
    const sectionId =
      typeof rule.sectionId === "string"
        ? rule.sectionId
        : rule.sectionId?._id || "";

    setRuleForm({
      ruleId: rule._id || rule.id,
      classId,
      sectionId,
      academicYear: rule.academicYear || currentAcademicYear(),
      admissionFee: String(rule.admissionFee || ""),
      isActive: rule.isActive ?? true,
      heads:
        rule.heads && rule.heads.length > 0
          ? rule.heads.map((head) => ({
              headKey: head.headKey,
              label: head.label,
              defaultAmount: String(head.defaultAmount),
              isOptional: head.isOptional,
            }))
          : [createRuleHead()],
    });
  };

  const addRuleHead = () => {
    setRuleForm((current) => ({
      ...current,
      heads: [...current.heads, createRuleHead()],
    }));
  };

  const removeRuleHead = (index: number) => {
    setRuleForm((current) => ({
      ...current,
      heads: current.heads.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const updateRuleHead = (
    index: number,
    key: keyof RuleHeadDraft,
    value: string | boolean,
  ) => {
    setRuleForm((current) => ({
      ...current,
      heads: current.heads.map((head, itemIndex) =>
        itemIndex === index ? { ...head, [key]: value } : head,
      ),
    }));
  };

  const printReceipt = (
    receipt: StudentAccountDetails["receipts"][number],
    accountData: StudentAccountDetails,
  ) => {
    const student = accountData.student;
    const admission = accountData.admission as any;
    const snapshot = receipt.schoolSnapshot;
    const getRefName = (ref: any) => (typeof ref === "string" ? ref : ref?.name || "");
    const className = getRefName(admission?.classId);
    const sectionName = getRefName(admission?.sectionId);
    const academicYear = admission?.academicYear || "";

    setPrintFeeBillData(
      mapReceiptToFeeBillData({
        school: {
          schoolName: snapshot.schoolName,
          schoolNamePrefix: snapshot.schoolNamePrefix,
          address: snapshot.address,
          phone: snapshot.phone,
          email: snapshot.email,
          pan: snapshot.pan,
          registrationNo: snapshot.registrationNo,
          logoUrl: snapshot.logoUrl,
          receiptFooter: snapshot.receiptFooter,
        },
        student: {
          fullname: student.fullname,
          admissionNumber: admission?.admissionNo,
          classLabel: className,
          sectionLabel: sectionName,
          academicYear,
        },
        receipt,
        issuedAt: formatDate(receipt.paymentDate),
      }),
    );
  };

  const printProFormaInvoice = async (studentId: string, month: string) => {
    setIsBillPrinting(true);
    try {
      const invoice = (await accountingApi.getStudentProFormaInvoice(
        studentId,
        month,
      )) as ProFormaInvoiceData;
      if (!invoice) throw new Error("No invoice data");
      openProFormaWindow([invoice]);
    } catch {
      toast.error("Failed to generate bill");
    } finally {
      setIsBillPrinting(false);
    }
  };

  if (!canUseAccounting) {
    return (
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-2">
          Accounting Access Restricted
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          You do not have finance/fee permissions to access this module.
          Principal can enable the required role permissions from Roles &
          Permissions.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Accounting Management
          </h1>
          <p className="text-muted-foreground">
            Manage admissions, fee rules, collections, student ledgers, and
            receipt settings
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-xs">
            <Wallet className="h-3.5 w-3.5 mr-1" />
            Accurate Ledger Posting
          </Badge>
          <Badge variant="secondary" className="text-xs">
            <Receipt className="h-3.5 w-3.5 mr-1" />
            Receipt Ready
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="admissions" className="w-full">
        <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b bg-transparent p-0">
          <TabsTrigger
            value="admissions"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Admissions
          </TabsTrigger>
          <TabsTrigger
            value="collections"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Collections
          </TabsTrigger>
          <TabsTrigger
            value="accounts"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Student Accounts
          </TabsTrigger>
          <TabsTrigger
            value="rules"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Fee Rules
          </TabsTrigger>
          <TabsTrigger
            value="settings"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Receipt Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="admissions" className="mt-4">
          {!canManageFinance ? (
            <Card className="p-5 text-sm text-gray-600">
              You need finance or fee permissions to create admissions.
            </Card>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <Card className="p-5 xl:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">New Admission Entry</h3>
                  {resolvedRuleQuery.isFetching && (
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Resolving class fee rule...
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label>Student Source</Label>
                    <HybridSelect
                      value={admissionForm.studentMode}
                      onValueChange={(value) =>
                        setAdmissionForm((current) => ({
                          ...current,
                          studentMode: value as "existing" | "new",
                        }))
                      }
                      options={[
                        { value: "existing", label: "Existing student" },
                        { value: "new", label: "Create new student" },
                      ]}
                      placeholder="Select source"
                      searchPlaceholder="Search source..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Academic Year</Label>
                    <Input
                      value={admissionForm.academicYear}
                      placeholder="YYYY-YYYY"
                      onChange={(event) => {
                        setAdmissionForm((current) => ({
                          ...current,
                          academicYear: event.target.value,
                          admissionFee: "",
                          additionalCharges: [createLine("uniform")],
                        }));
                        setIsAdmissionFeeTouched(false);
                        setIsAdmissionChargesTouched(false);
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Admission Date</Label>
                    <DualDateInput
                      value={admissionForm.admissionDate}
                      onChange={(nextDate) =>
                        setAdmissionForm((current) => ({
                          ...current,
                          admissionDate: nextDate,
                        }))
                      }
                      allowClear={false}
                    />
                  </div>
                </div>

                {admissionForm.studentMode === "existing" ? (
                  <div className="space-y-1.5">
                    <Label>Existing Student</Label>
                    <HybridSelect
                      value={admissionForm.existingStudentId || undefined}
                      onValueChange={(value) =>
                        setAdmissionForm((current) => ({
                          ...current,
                          existingStudentId: value,
                        }))
                      }
                      options={students.map((student) => ({
                        value: student._id,
                        label: `${student.fullname} (${student.username})`,
                        keywords: `${student.phone} ${student.email || ""}`,
                      }))}
                      placeholder="Select existing student"
                      searchPlaceholder="Search student..."
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Full Name</Label>
                      <Input
                        value={admissionForm.newStudent.fullname}
                        onChange={(event) =>
                          setAdmissionForm((current) => ({
                            ...current,
                            newStudent: {
                              ...current.newStudent,
                              fullname: event.target.value,
                            },
                          }))
                        }
                        placeholder="Student full name"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Phone</Label>
                      <Input
                        value={admissionForm.newStudent.phone}
                        onChange={(event) =>
                          setAdmissionForm((current) => ({
                            ...current,
                            newStudent: {
                              ...current.newStudent,
                              phone: event.target.value,
                            },
                          }))
                        }
                        placeholder="Phone"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Email (Optional)</Label>
                      <Input
                        value={admissionForm.newStudent.email}
                        onChange={(event) =>
                          setAdmissionForm((current) => ({
                            ...current,
                            newStudent: {
                              ...current.newStudent,
                              email: event.target.value,
                            },
                          }))
                        }
                        placeholder="Email"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Password (Optional)</Label>
                      <Input
                        type="text"
                        value={admissionForm.newStudent.password}
                        onChange={(event) =>
                          setAdmissionForm((current) => ({
                            ...current,
                            newStudent: {
                              ...current.newStudent,
                              password: event.target.value,
                            },
                          }))
                        }
                        placeholder="Leave blank for auto-generated"
                      />
                    </div>
                    <div className="space-y-1.5 md:col-span-2">
                      <Label>Address</Label>
                      <Input
                        value={admissionForm.newStudent.address}
                        onChange={(event) =>
                          setAdmissionForm((current) => ({
                            ...current,
                            newStudent: {
                              ...current.newStudent,
                              address: event.target.value,
                            },
                          }))
                        }
                        placeholder="Address"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label>Class</Label>
                    <HybridSelect
                      value={admissionForm.classId || undefined}
                      onValueChange={(value) => {
                        setAdmissionForm((current) => ({
                          ...current,
                          classId: value,
                          sectionId: "",
                          admissionFee: "",
                          additionalCharges: [createLine("uniform")],
                        }));
                        setIsAdmissionFeeTouched(false);
                        setIsAdmissionChargesTouched(false);
                      }}
                      options={mainClasses.map((classItem) => ({
                        value: classItem._id,
                        label: `${classItem.name} (${classItem.academicYear})`,
                        keywords: classItem.grade,
                      }))}
                      placeholder="Select class"
                      searchPlaceholder="Search class..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Section (Optional)</Label>
                    <HybridSelect
                      value={admissionForm.sectionId || "none"}
                      onValueChange={(value) => {
                        setAdmissionForm((current) => ({
                          ...current,
                          sectionId: value === "none" ? "" : value,
                          admissionFee: "",
                          additionalCharges: [createLine("uniform")],
                        }));
                        setIsAdmissionFeeTouched(false);
                        setIsAdmissionChargesTouched(false);
                      }}
                      options={[
                        { value: "none", label: "No section" },
                        ...admissionSections.map((section) => ({
                          value: section._id,
                          label: section.name,
                          keywords: section.academicYear,
                        })),
                      ]}
                      placeholder="No section"
                      searchPlaceholder="Search section..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Admission Fee</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={resolvedAdmissionFee}
                      placeholder="Auto from fee rule"
                      onChange={(event) => {
                        setAdmissionForm((current) => ({
                          ...current,
                          admissionFee: event.target.value,
                        }));
                        setIsAdmissionFeeTouched(true);
                      }}
                    />
                  </div>
                </div>

                <LineEditor
                  title="Additional Charges"
                  lines={admissionForm.additionalCharges}
                  onChange={(nextLines) => {
                    setAdmissionForm((current) => ({
                      ...current,
                      additionalCharges: nextLines,
                    }));
                    setIsAdmissionChargesTouched(true);
                  }}
                  emptyLabel="No additional charges yet"
                  defaultHead="uniform"
                />

                <LineEditor
                  title="Discounts"
                  lines={admissionForm.discounts}
                  onChange={(nextLines) =>
                    setAdmissionForm((current) => ({
                      ...current,
                      discounts: nextLines,
                    }))
                  }
                  emptyLabel="No discounts yet"
                  defaultHead="other"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Initial Payment</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={admissionForm.initialPaymentAmount}
                      onChange={(event) =>
                        setAdmissionForm((current) => ({
                          ...current,
                          initialPaymentAmount: event.target.value,
                        }))
                      }
                      placeholder="0.00"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Payment Method</Label>
                    <HybridSelect
                      value={admissionForm.initialPaymentMethod}
                      onValueChange={(value) =>
                        setAdmissionForm((current) => ({
                          ...current,
                          initialPaymentMethod: value as ReceiptPaymentMethod,
                        }))
                      }
                      options={paymentMethodHybridOptions}
                      placeholder="Payment method"
                      searchPlaceholder="Search method..."
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Admission Notes</Label>
                  <Textarea
                    rows={2}
                    value={admissionForm.notes}
                    onChange={(event) =>
                      setAdmissionForm((current) => ({
                        ...current,
                        notes: event.target.value,
                      }))
                    }
                    placeholder="Additional admission notes"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold">Documents</h4>
                    <span className="text-xs text-gray-500">
                      Max 10MB per file
                    </span>
                  </div>

                  <FileUpload
                    onUploadComplete={handleAdmissionDocumentUpload}
                    allowMultiple
                    maxSizeMB={10}
                    accept=".pdf,.doc,.docx,.xlsx,.xls,.jpg,.jpeg,.png"
                    folder={user?.schoolSlug}
                    helperText="PDF, DOC/DOCX, XLS/XLSX, JPG/PNG (max 10MB per file)"
                  />

                  {admissionForm.documents.length > 0 ? (
                    <div className="space-y-2">
                      <div className="text-xs text-gray-500">
                        Uploaded files: {admissionForm.documents.length}
                      </div>
                      {admissionForm.documents.map((document, index) => (
                        <div
                          key={`doc-${index}`}
                          className="flex items-center justify-between gap-2 rounded-md border p-2"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium truncate">
                              {document.name}
                            </div>
                            <div className="text-xs text-gray-500">
                              {document.type || "file"} •{" "}
                              {formatBytes(document.size)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <a
                              href={document.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs underline text-blue-600"
                            >
                              View
                            </a>
                            <Button
                              type="button"
                              variant="ghost"
                              className="h-8 px-2"
                              onClick={() => removeAdmissionDocument(index)}
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-gray-500">
                      No documents uploaded yet.
                    </div>
                  )}
                </div>

                <Button
                  type="button"
                  className="w-full md:w-auto"
                  onClick={() => createAdmissionMutation.mutate()}
                  disabled={createAdmissionMutation.isPending}
                >
                  {createAdmissionMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving admission...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Admission
                    </>
                  )}
                </Button>
              </Card>

              <Card className="p-5 space-y-4">
                <h3 className="text-lg font-semibold">Admission Summary</h3>

                <div className="rounded-lg border p-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span>Admission Fee</span>
                    <span className="font-medium">
                      {currency(toAmount(resolvedAdmissionFee))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Additional Charges</span>
                    <span className="font-medium">
                      {currency(admissionAdditionalTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Discounts</span>
                    <span className="font-medium">
                      {currency(admissionDiscountTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t pt-2">
                    <span className="font-semibold">Total Payable</span>
                    <span className="font-semibold">
                      {currency(admissionPayable)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Initial Paid</span>
                    <span className="font-medium">
                      {currency(toAmount(admissionForm.initialPaymentAmount))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t pt-2">
                    <span className="font-semibold">Remaining Balance</span>
                    <span className="font-semibold">
                      {currency(admissionRemaining)}
                    </span>
                  </div>
                </div>

                {resolvedRuleQuery.data ? (
                  <div className="rounded-lg border p-3 space-y-2 text-sm">
                    <div className="font-semibold">Applied Fee Rule</div>
                    <div>
                      Admission Fee:{" "}
                      {currency(resolvedRuleQuery.data.admissionFee || 0)}
                    </div>
                    <div>
                      Default Heads: {resolvedRuleQuery.data.heads.length}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed p-3 text-sm text-gray-500">
                    No matching fee rule resolved for selected
                    class/section/year.
                  </div>
                )}

                <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                  Tip: Admission fee and default heads auto-load from class fee
                  rule, then stay editable before final save.
                </div>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="collections" className="mt-4">
          {!canManageFinance ? (
            <Card className="p-5 text-sm text-gray-600">
              You need finance or fee permissions to record collections.
            </Card>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <Card className="p-5 xl:col-span-2 space-y-4">
                <h3 className="text-lg font-semibold">Fee Collection Entry</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Student</Label>
                    <HybridSelect
                      value={collectionForm.studentUserId || undefined}
                      onValueChange={(value) => {
                        setCollectionForm((current) => ({
                          ...current,
                          studentUserId: value,
                        }));
                        setSelectedStudentId(value);
                      }}
                      options={students.map((student) => ({
                        value: student._id,
                        label: `${student.fullname} (${student.username})`,
                        keywords: `${student.phone} ${student.email || ""}`,
                      }))}
                      placeholder="Select student"
                      searchPlaceholder="Search student..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Payment Method</Label>
                    <HybridSelect
                      value={collectionForm.paymentMethod}
                      onValueChange={(value) =>
                        setCollectionForm((current) => ({
                          ...current,
                          paymentMethod: value as ReceiptPaymentMethod,
                        }))
                      }
                      options={paymentMethodHybridOptions}
                      placeholder="Select method"
                      searchPlaceholder="Search method..."
                    />
                  </div>
                </div>

                <LineEditor
                  title="Charges"
                  lines={collectionForm.charges}
                  onChange={(nextLines) =>
                    setCollectionForm((current) => ({
                      ...current,
                      charges: nextLines,
                    }))
                  }
                  emptyLabel="No charges yet"
                  defaultHead="tuition"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Discount Amount</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={collectionForm.discountAmount}
                      onChange={(event) =>
                        setCollectionForm((current) => ({
                          ...current,
                          discountAmount: event.target.value,
                        }))
                      }
                      placeholder="0.00"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Amount Paid</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={collectionForm.amountPaid}
                      onChange={(event) =>
                        setCollectionForm((current) => ({
                          ...current,
                          amountPaid: event.target.value,
                        }))
                      }
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Collection Notes</Label>
                  <Textarea
                    rows={2}
                    value={collectionForm.notes}
                    onChange={(event) =>
                      setCollectionForm((current) => ({
                        ...current,
                        notes: event.target.value,
                      }))
                    }
                    placeholder="Notes for this collection entry"
                  />
                </div>

                <Button
                  type="button"
                  onClick={() => recordCollectionMutation.mutate()}
                  disabled={recordCollectionMutation.isPending}
                >
                  {recordCollectionMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Posting collection...
                    </>
                  ) : (
                    <>
                      <BadgeDollarSign className="h-4 w-4 mr-2" />
                      Post Collection
                    </>
                  )}
                </Button>
              </Card>

              <Card className="p-5 space-y-4">
                <h3 className="text-lg font-semibold">Collection Summary</h3>

                <div className="rounded-lg border p-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span>Opening Balance</span>
                    <span>{currency(collectionOpeningBalance)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>New Charges</span>
                    <span>{currency(collectionChargeTotal)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Discount</span>
                    <span>
                      {currency(toAmount(collectionForm.discountAmount))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t pt-2">
                    <span className="font-semibold">Payable</span>
                    <span className="font-semibold">
                      {currency(collectionPayable)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Amount Paid</span>
                    <span>{currency(toAmount(collectionForm.amountPaid))}</span>
                  </div>
                  <div className="flex items-center justify-between border-t pt-2">
                    <span className="font-semibold">Closing Balance</span>
                    <span className="font-semibold">
                      {currency(collectionClosing)}
                    </span>
                  </div>
                </div>

                {selectedAccount ? (
                  <div className="rounded-lg border p-3 text-sm space-y-1">
                    <div className="font-semibold">Current Account</div>
                    <div>{selectedAccount.student.fullname}</div>
                    <div className="text-gray-500">
                      Admission: {selectedAccount.admissionNo}
                    </div>
                    <div className="text-gray-500">
                      Class: {selectedAccount.className}
                      {selectedAccount.sectionName
                        ? ` / ${selectedAccount.sectionName}`
                        : ""}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed p-3 text-sm text-gray-500">
                    Select a student to see payable context.
                  </div>
                )}
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="accounts" className="mt-4">
          {!canManageFinance ? (
            <Card className="p-5 text-sm text-gray-600">
              You need finance or ledger permissions to view student accounts.
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="p-4 space-y-3 lg:col-span-1">
                <div className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-gray-400" />
                  <Input
                    value={studentSearch}
                    onChange={(event) => setStudentSearch(event.target.value)}
                    placeholder="Search student / phone / admission"
                  />
                </div>

                <div className="max-h-[620px] overflow-auto space-y-2">
                  {studentsQuery.isLoading ? (
                    <div className="flex items-center justify-center py-8 text-sm text-gray-500">
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />{" "}
                      Loading...
                    </div>
                  ) : accounts.length === 0 ? (
                    <div className="rounded-md border border-dashed p-3 text-sm text-gray-500">
                      No admitted students found.
                    </div>
                  ) : (
                    accounts.map((account) => (
                      <button
                        key={account.admissionId}
                        type="button"
                        className={`w-full text-left rounded-lg border p-3 transition ${
                          effectiveSelectedStudentId === account.student._id
                            ? "border-blue-500 bg-blue-50"
                            : "hover:border-gray-300"
                        }`}
                        onClick={() =>
                          setSelectedStudentId(account.student._id)
                        }
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-medium text-sm">
                              {account.student.fullname}
                            </div>
                            <div className="text-xs text-gray-500">
                              {account.student.username} • {account.admissionNo}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5">
                              {account.className}
                              {account.sectionName
                                ? ` / ${account.sectionName}`
                                : ""}
                            </div>
                          </div>

                          <Badge
                            variant={
                              account.currentBalance > 0
                                ? "destructive"
                                : "secondary"
                            }
                            className="text-[10px]"
                          >
                            {currency(account.currentBalance)}
                          </Badge>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </Card>

              <Card className="p-4 lg:col-span-2 space-y-4">
                {studentAccountQuery.isLoading ? (
                  <div className="flex items-center justify-center py-10 text-sm text-gray-500">
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Loading
                    student account...
                  </div>
                ) : !studentAccountQuery.data ? (
                  <div className="rounded-md border border-dashed p-4 text-sm text-gray-500">
                    Select a student to view full account history.
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-lg border p-3">
                        <div className="text-xs uppercase tracking-wide text-gray-500">
                          Student
                        </div>
                        <div className="font-semibold mt-1 flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          {studentAccountQuery.data.student.fullname}
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          @{studentAccountQuery.data.student.username} •{" "}
                          {studentAccountQuery.data.student.phone}
                        </div>
                      </div>

                      <div className="rounded-lg border p-3">
                        <div className="text-xs uppercase tracking-wide text-gray-500">
                          Active Admission
                        </div>
                        {studentAccountQuery.data.admission ? (
                          <>
                            <div className="font-semibold mt-1 flex items-center gap-2">
                              <GraduationCap className="h-4 w-4" />
                              {studentAccountQuery.data.admission.admissionNo}
                            </div>
                            <div className="text-sm text-gray-500 mt-1">
                              {typeof studentAccountQuery.data.admission
                                .classId === "string"
                                ? studentAccountQuery.data.admission.classId
                                : studentAccountQuery.data.admission.classId
                                    .name}
                              {studentAccountQuery.data.admission.sectionId
                                ? ` / ${
                                    typeof studentAccountQuery.data.admission
                                      .sectionId === "string"
                                      ? studentAccountQuery.data.admission
                                          .sectionId
                                      : studentAccountQuery.data.admission
                                          .sectionId.name
                                  }`
                                : ""}
                            </div>
                            <div className="mt-2 text-sm">
                              Balance:{" "}
                              {currency(
                                studentAccountQuery.data.admission
                                  .currentBalance,
                              )}
                            </div>
                          </>
                        ) : (
                          <div className="text-sm text-gray-500 mt-1">
                            No active admission
                          </div>
                        )}
                      </div>
                    </div>

                    {studentAccountQuery.data.admission && (
                      <div className="rounded-lg border p-3 flex flex-wrap items-end gap-3">
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs text-gray-500">
                            Billing Month
                          </Label>
                          <Input
                            type="month"
                            value={billMonth}
                            onChange={(e) => setBillMonth(e.target.value)}
                            className="w-40 h-8 text-sm"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBillPrinting}
                          onClick={() =>
                            printProFormaInvoice(
                              studentAccountQuery.data.student._id,
                              billMonth,
                            )
                          }
                        >
                          {isBillPrinting ? (
                            <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                          ) : (
                            <Printer className="h-4 w-4 mr-1" />
                          )}
                          Print Bill
                        </Button>
                      </div>
                    )}

                    <div className="rounded-lg border p-3 space-y-2">
                      <h4 className="font-semibold text-sm">Documents</h4>
                      {!studentAccountQuery.data.admission?.documents
                        ?.length ? (
                        <div className="text-sm text-gray-500">
                          No documents attached.
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {studentAccountQuery.data.admission.documents.map(
                            (document, index) => (
                              <a
                                key={`doc-list-${index}`}
                                href={document.url}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center justify-between rounded-md border p-2 text-sm hover:bg-gray-50"
                              >
                                <span>
                                  {document.name}
                                  {document.type ? ` (${document.type})` : ""}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {formatDate(document.uploadedAt)}
                                </span>
                              </a>
                            ),
                          )}
                        </div>
                      )}
                    </div>

                    {studentAccountQuery.data.admissionsHistory &&
                      studentAccountQuery.data.admissionsHistory.length > 0 && (
                        <div className="rounded-lg border p-3 space-y-2">
                          <h4 className="font-semibold text-sm">
                            Admissions History
                          </h4>
                          <div className="space-y-1">
                            {studentAccountQuery.data.admissionsHistory.map(
                              (history) => (
                                <div
                                  key={history._id}
                                  className="flex items-center justify-between rounded-md border p-2 text-sm"
                                >
                                  <div>
                                    <div className="font-medium">
                                      {history.admissionNo}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {history.academicYear} •{" "}
                                      {formatDate(history.admissionDate)}
                                    </div>
                                  </div>
                                  <Badge
                                    variant={
                                      history.status === "active"
                                        ? "secondary"
                                        : "outline"
                                    }
                                  >
                                    {history.status}
                                  </Badge>
                                </div>
                              ),
                            )}
                          </div>
                        </div>
                      )}

                    <div className="rounded-lg border p-3">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-sm">
                          Ledger Entries
                        </h4>
                        <span className="text-xs text-gray-500">
                          {studentAccountQuery.data.ledgerEntries.length}{" "}
                          entries
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b text-left text-xs text-gray-500">
                              <th className="py-2 pr-2">Date</th>
                              <th className="py-2 pr-2">Type</th>
                              <th className="py-2 pr-2">Description</th>
                              <th className="py-2 pr-2 text-right">Amount</th>
                              <th className="py-2 text-right">Balance</th>
                            </tr>
                          </thead>
                          <tbody>
                            {studentAccountQuery.data.ledgerEntries
                              .slice(0, 120)
                              .map((entry) => (
                                <tr
                                  key={entry._id}
                                  className="border-b last:border-0"
                                >
                                  <td className="py-2 pr-2 text-xs text-gray-500">
                                    {formatDate(entry.entryDate)}
                                  </td>
                                  <td className="py-2 pr-2 capitalize text-xs">
                                    {entry.entryType}
                                  </td>
                                  <td className="py-2 pr-2">
                                    {entry.description}
                                  </td>
                                  <td className="py-2 pr-2 text-right">
                                    {currency(entry.amount)}
                                  </td>
                                  <td className="py-2 text-right font-medium">
                                    {currency(entry.runningBalance)}
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="rounded-lg border p-3 space-y-2">
                      <h4 className="font-semibold text-sm">Receipts</h4>
                      {studentAccountQuery.data.receipts.length === 0 ? (
                        <div className="text-sm text-gray-500">
                          No receipts generated yet.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {studentAccountQuery.data.receipts.map(
                            (receiptItem) => (
                              <div
                                key={receiptItem._id}
                                className="rounded-md border p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2"
                              >
                                <div className="text-sm space-y-0.5">
                                  <div className="font-medium flex items-center gap-2">
                                    <Receipt className="h-4 w-4" />
                                    {receiptItem.receiptNo}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {formatDate(receiptItem.paymentDate)} •
                                    {` ${paymentMethodLabels[receiptItem.paymentMethod]} `}
                                    • Paid {currency(receiptItem.amountPaid)}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    Closing Balance:{" "}
                                    {currency(receiptItem.closingBalance)}
                                  </div>
                                </div>

                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    printReceipt(
                                      receiptItem,
                                      studentAccountQuery.data,
                                    )
                                  }
                                >
                                  <Printer className="h-4 w-4 mr-1" />
                                  Print Receipt
                                </Button>
                              </div>
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="rules" className="mt-4">
          {!canManageFeeStructure ? (
            <Card className="p-5 text-sm text-gray-600">
              You need fee structure permissions to manage class admission
              rules.
            </Card>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <Card className="p-5 xl:col-span-2 space-y-4">
                <h3 className="text-lg font-semibold">
                  Class / Section Fee Rule
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label>Class</Label>
                    <HybridSelect
                      value={ruleForm.classId || undefined}
                      onValueChange={(value) =>
                        setRuleForm((current) => ({
                          ...current,
                          classId: value,
                          sectionId: "",
                        }))
                      }
                      options={mainClasses.map((classItem) => ({
                        value: classItem._id,
                        label: `${classItem.name} (${classItem.academicYear})`,
                        keywords: classItem.grade,
                      }))}
                      placeholder="Select class"
                      searchPlaceholder="Search class..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Section</Label>
                    <HybridSelect
                      value={ruleForm.sectionId || "none"}
                      onValueChange={(value) =>
                        setRuleForm((current) => ({
                          ...current,
                          sectionId: value === "none" ? "" : value,
                        }))
                      }
                      options={[
                        { value: "none", label: "No section" },
                        ...ruleSections.map((section) => ({
                          value: section._id,
                          label: section.name,
                          keywords: section.academicYear,
                        })),
                      ]}
                      placeholder="No section"
                      searchPlaceholder="Search section..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Academic Year (Optional)</Label>
                    <Input
                      value={ruleForm.academicYear}
                      onChange={(event) =>
                        setRuleForm((current) => ({
                          ...current,
                          academicYear: event.target.value,
                        }))
                      }
                      placeholder="YYYY-YYYY"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Admission Fee</Label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={ruleForm.admissionFee}
                    onChange={(event) =>
                      setRuleForm((current) => ({
                        ...current,
                        admissionFee: event.target.value,
                      }))
                    }
                    placeholder="Admission fee"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold">Default Heads</h4>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addRuleHead}
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Add Head
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {ruleForm.heads.map((head, index) => (
                      <div
                        key={`rule-head-${index}`}
                        className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-md border p-2"
                      >
                        <HybridSelect
                          value={head.headKey}
                          onValueChange={(value) =>
                            updateRuleHead(
                              index,
                              "headKey",
                              value as FeeHeadKey,
                            )
                          }
                          options={feeHeadHybridOptions}
                          placeholder="Head"
                          searchPlaceholder="Search head..."
                          className="md:col-span-3"
                        />

                        <Input
                          className="md:col-span-4"
                          value={head.label}
                          onChange={(event) =>
                            updateRuleHead(index, "label", event.target.value)
                          }
                          placeholder="Label"
                        />

                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          className="md:col-span-3"
                          value={head.defaultAmount}
                          onChange={(event) =>
                            updateRuleHead(
                              index,
                              "defaultAmount",
                              event.target.value,
                            )
                          }
                          placeholder="Default amount"
                        />

                        <Button
                          type="button"
                          variant={head.isOptional ? "secondary" : "outline"}
                          className="md:col-span-1 h-10"
                          onClick={() =>
                            updateRuleHead(
                              index,
                              "isOptional",
                              !head.isOptional,
                            )
                          }
                        >
                          {head.isOptional ? "Opt" : "Req"}
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          className="md:col-span-1 h-10"
                          onClick={() => removeRuleHead(index)}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => createOrUpdateRuleMutation.mutate()}
                    disabled={createOrUpdateRuleMutation.isPending}
                  >
                    {createOrUpdateRuleMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        {ruleForm.ruleId
                          ? "Update Fee Rule"
                          : "Create Fee Rule"}
                      </>
                    )}
                  </Button>

                  {ruleForm.ruleId && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setRuleForm({
                          classId: "",
                          sectionId: "",
                          academicYear: currentAcademicYear(),
                          admissionFee: "",
                          isActive: true,
                          heads: [createRuleHead()],
                        })
                      }
                    >
                      Clear Edit
                    </Button>
                  )}
                </div>
              </Card>

              <Card className="p-5 space-y-4">
                <h3 className="text-lg font-semibold">Existing Rules</h3>

                {feeRulesQuery.isLoading ? (
                  <div className="flex items-center text-sm text-gray-500">
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading
                    rules...
                  </div>
                ) : !feeRulesQuery.data ||
                  !Array.isArray(feeRulesQuery.data.rules) ||
                  feeRulesQuery.data.rules.length === 0 ? (
                  <div className="rounded-md border border-dashed p-3 text-sm text-gray-500">
                    No fee rules defined yet.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[640px] overflow-auto">
                    {feeRulesQuery.data.rules.map((rule: FeeRuleRecord) => {
                      const ruleId = String(rule._id || "");
                      const classData =
                        typeof rule.classId === "object" && rule.classId
                          ? (rule.classId as { name?: string })
                          : null;
                      const sectionData =
                        typeof rule.sectionId === "object" && rule.sectionId
                          ? (rule.sectionId as { name?: string })
                          : null;

                      return (
                        <button
                          key={ruleId}
                          type="button"
                          className="w-full text-left rounded-lg border p-3 hover:border-gray-300"
                          onClick={() =>
                            handleUseRule(
                              rule as Parameters<typeof handleUseRule>[0],
                            )
                          }
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-medium text-sm">
                                {classData?.name || "Class"}
                                {sectionData?.name
                                  ? ` / ${sectionData.name}`
                                  : ""}
                              </div>
                              <div className="text-xs text-gray-500">
                                {String(rule.academicYear || "All years")}
                              </div>
                            </div>
                            <Badge variant="secondary" className="text-[10px]">
                              {currency(toAmount(rule.admissionFee))}
                            </Badge>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="settings" className="mt-4">
          {!canManageReceiptSettings ? (
            <Card className="p-5 text-sm text-gray-600">
              You need receipt or finance permissions to update school receipt
              details.
            </Card>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <Card className="p-5 xl:col-span-2 space-y-4">
                <h3 className="text-lg font-semibold">School Receipt Header</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>School Name</Label>
                    <Input
                      value={schoolForm.schoolName}
                      onChange={(event) =>
                        setSchoolDraft((current) => ({
                          ...current,
                          schoolName: event.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>School Name Top Line (optional)</Label>
                    <Input
                      value={schoolForm.schoolNamePrefix ?? ""}
                      placeholder="e.g. Jay Shree Muktinath"
                      onChange={(event) =>
                        setSchoolDraft((current) => ({
                          ...current,
                          schoolNamePrefix: event.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Receipt Prefix</Label>
                    <Input
                      value={schoolForm.receiptPrefix}
                      onChange={(event) =>
                        setSchoolDraft((current) => ({
                          ...current,
                          receiptPrefix: event.target.value,
                        }))
                      }
                      placeholder="RCT"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <Label>Address</Label>
                    <Input
                      value={schoolForm.address}
                      onChange={(event) =>
                        setSchoolDraft((current) => ({
                          ...current,
                          address: event.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Phone</Label>
                    <Input
                      value={schoolForm.phone}
                      onChange={(event) =>
                        setSchoolDraft((current) => ({
                          ...current,
                          phone: event.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Email</Label>
                    <Input
                      value={schoolForm.email}
                      onChange={(event) =>
                        setSchoolDraft((current) => ({
                          ...current,
                          email: event.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>PAN</Label>
                    <Input
                      value={schoolForm.pan}
                      onChange={(event) =>
                        setSchoolDraft((current) => ({
                          ...current,
                          pan: event.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Registration No</Label>
                    <Input
                      value={schoolForm.registrationNo}
                      onChange={(event) =>
                        setSchoolDraft((current) => ({
                          ...current,
                          registrationNo: event.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <Label>Logo URL</Label>
                    <Input
                      value={schoolForm.logoUrl}
                      onChange={(event) =>
                        setSchoolDraft((current) => ({
                          ...current,
                          logoUrl: event.target.value,
                        }))
                      }
                      placeholder="https://..."
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <Label>Receipt Footer</Label>
                    <Textarea
                      rows={3}
                      value={schoolForm.receiptFooter}
                      onChange={(event) =>
                        setSchoolDraft((current) => ({
                          ...current,
                          receiptFooter: event.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={() => saveSchoolProfileMutation.mutate()}
                  disabled={saveSchoolProfileMutation.isPending}
                >
                  {saveSchoolProfileMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Receipt Settings
                    </>
                  )}
                </Button>
              </Card>

              <Card className="p-5 space-y-4">
                <h3 className="text-lg font-semibold">Receipt Preview</h3>

                <div className="rounded-lg border p-3 space-y-1">
                  {schoolForm.schoolNamePrefix && (
                    <div className="text-xs font-semibold">
                      {schoolForm.schoolNamePrefix}
                    </div>
                  )}
                  <div className="font-semibold text-base">
                    {schoolForm.schoolName || "School Name"}
                  </div>
                  <div className="text-xs text-gray-500">
                    {schoolForm.address || "Address"}
                  </div>
                  <div className="text-xs text-gray-500">
                    {schoolForm.phone || "Phone"}
                    {schoolForm.email ? ` | ${schoolForm.email}` : ""}
                  </div>
                  <div className="text-xs text-gray-500">
                    {schoolForm.registrationNo
                      ? `Reg: ${schoolForm.registrationNo}`
                      : "Reg: -"}
                    {schoolForm.pan ? ` | PAN: ${schoolForm.pan}` : ""}
                  </div>
                </div>

                <div className="rounded-lg border border-dashed p-3 text-xs text-gray-600">
                  Receipt No format: {schoolForm.receiptPrefix || "RCT"}
                  -xxxxxxxx-xxx
                </div>

                <div className="rounded-lg bg-slate-50 border p-3 text-xs text-gray-600">
                  <div className="font-medium mb-1">Footer</div>
                  {schoolForm.receiptFooter || "Thank you for your payment."}
                </div>
              </Card>

              <div className="md:col-span-2">
                <GradingScaleEditor />
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog
        open={collectionSuccessOpen}
        onOpenChange={setCollectionSuccessOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Collection Posted Successfully</DialogTitle>
            <DialogDescription>
              Payment was recorded and receipt is ready to print from here.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border p-3 text-sm space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Receipt</span>
              <span className="font-medium">
                {collectionSuccessReceiptNo || "Generating..."}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Amount Paid</span>
              <span className="font-medium">
                {currency(collectionSuccessAmountPaid)}
              </span>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCollectionSuccessOpen(false)}
            >
              Close
            </Button>
            <Button
              onClick={() => {
                if (
                  !collectionSuccessPrintableReceipt ||
                  !collectionSuccessPrintableAccount
                ) {
                  return;
                }
                printReceipt(
                  collectionSuccessPrintableReceipt,
                  collectionSuccessPrintableAccount,
                );
              }}
              disabled={
                collectionSuccessPreparingPrint ||
                !collectionSuccessPrintableReceipt ||
                !collectionSuccessPrintableAccount
              }
            >
              {collectionSuccessPreparingPrint ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Preparing receipt...
                </>
              ) : (
                <>
                  <Printer className="h-4 w-4 mr-2" />
                  Print Receipt
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {classesQuery.isLoading && (
        <div className="text-xs text-gray-500 flex items-center gap-2">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Loading class and section mapping...
        </div>
      )}

      {(studentsQuery.error ||
        feeRulesQuery.error ||
        schoolProfileQuery.error) && (
        <Card className="p-4 border-red-200 bg-red-50 text-red-700 text-sm">
          {(studentsQuery.error as Error)?.message ||
            (feeRulesQuery.error as Error)?.message ||
            (schoolProfileQuery.error as Error)?.message ||
            "Failed to load accounting data"}
        </Card>
      )}

      <Card className="p-4 text-xs text-gray-600 space-y-1">
        <div className="font-semibold text-gray-800">
          What gets posted automatically
        </div>
        <div className="flex items-center gap-2">
          <BookOpen className="h-3.5 w-3.5" />
          Admission and collection entries create ledger lines (charges,
          discounts, payments) and update running balance.
        </div>
        <div className="flex items-center gap-2">
          <FileText className="h-3.5 w-3.5" />
          Every payment can generate printable receipts with school snapshot
          details.
        </div>
      </Card>

      {printFeeBillData && (
        <PrintPreviewDialog
          open={!!printFeeBillData}
          onOpenChange={(open) => !open && setPrintFeeBillData(null)}
          kind="feeBill"
          data={printFeeBillData}
        />
      )}
    </div>
  );
}
