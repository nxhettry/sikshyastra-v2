import { randomUUID } from "crypto";
import {
  AdmissionLineInput,
  BulkChargeLineInput,
  BulkChargeScope,
  CreateAdmissionInput,
  CreateBulkChargeInput,
  CreateCollectionInput,
  FeeCollectionSummaryFilters,
  FeeRuleFilters,
  FeeRuleInput,
  FeeRuleUpdateInput,
  PromoteStudentsInput,
  SchoolProfileInput,
} from "./accounting.dto";
import {
  accountingAdmissionRepo,
  accountingFeeRuleRepo,
  accountingLedgerEntryRepo,
  accountingPaymentAllocationRepo,
  accountingPrisma,
  accountingReceiptRepo,
  batchRepo,
  classRepo,
  studentProfileRepo,
  studentScholarshipRepo,
  userRepo,
} from "./accounting.repo";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { resolveCurrentFiscalYearId, tryResolveCurrentFiscalYearId } from "../../lib/current-fiscal-year";
import { logServerError } from "../../lib/error-logger";
import { chargeLinesForPeriod } from "./billing-utils";
import {
  MONTHLY_CONFIG,
  billingPeriodOf,
  billingStartMonth,
  cycleLabel,
  formatMonthRange,
  type BillingPeriod,
  type CycleConfig,
} from "./billing-cycle";
import { createCycleResolver, resolveCycleConfig } from "./course-session.service";
import { installmentService } from "./installment.service";
import { feeHeadService } from "./fee-head.service";
import { schoolMonthKeyOf } from "./school-time";
import { academicYearRepository } from "../academic-year/academic-year.repo";
import { enrollmentService } from "../enrollment/enrollment.service";
import {
  ADMISSION_PERIOD,
  OPENING_BALANCE_PERIOD,
  deriveLedgerBalance,
  isVoidRelatedEntry,
  planAllocations,
  type BalanceAllocation,
  type LedgerBucket,
} from "./ledger-balance";
import {
  BILLABLE_AWARD_FILTER,
  getBillableAwards,
  scholarshipService,
} from "./scholarship.service";
import { projectDiscountLines } from "./scholarship-calculator";
import {
  buildLedgerFromLines as buildLedgerFromLinesHelper,
  ensureBatch as ensureBatchHelper,
  ensureClassAndSection as ensureClassAndSectionHelper,
  generateAdmissionNo as generateAdmissionNoHelper,
  generateGLVoucherNumber as generateGLVoucherNumberHelper,
  generateUniqueUsername as generateUniqueUsernameHelper,
  resolveGLAccountByCode as resolveGLAccountByCodeHelper,
} from "./accounting-helpers";

// Maps the fee headKey used in the accounting module to the GL income account code.
const HEAD_KEY_TO_INCOME_CODE: Record<string, string> = {
  admission: "4120",
  tuition: "4110",
  exam: "4130",
  transport: "4140",
  sports: "4170",
  uniform: "4180",
  extra: "4170",
  other: "4400",
};
// Fall back to Other Income when a headKey is unrecognised.
const GL_CODE_OTHER_INCOME = "4400";
const GL_CODE_STUDENT_RECEIVABLE = "1131";
const GL_CODE_DISCOUNT_CONTRA = "4500";
const GL_CODE_CASH = "1111";
const GL_CODE_BANK = "1121";

function paymentMethodToGLCode(method: string): string {
  return method === "cash" ? GL_CODE_CASH : GL_CODE_BANK;
}

type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

type GenericMap = Record<string, unknown>;

type FeeRuleHead = {
  headKey: string;
  label: string;
  defaultAmount: number;
  billingFrequency: string;
  chargeMonth?: number;
  isOptional: boolean;
};

type ReceiptLineItem = {
  headKey: string;
  label: string;
  amount: number;
  lineType: "charge" | "discount";
};

const createServiceError = (
  message: string,
  statusCode: number,
  details?: unknown,
): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const roundCurrency = (value: number) => {
  return Math.round((value + Number.EPSILON) * 100) / 100;
};

const formatBillingMonth = (billingMonth: string) => {
  const [y, m] = billingMonth.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
};

const bulkLineDiscountOf = (line: BulkChargeLineInput): number => {
  if (!line.discount) return 0;
  const raw =
    line.discount.type === "PERCENTAGE"
      ? (line.amount * line.discount.value) / 100
      : line.discount.value;
  return roundCurrency(Math.min(raw, line.amount));
};

/** First month an admission is billed for (the session start for a late joiner). */
const billingStartOf = (config: CycleConfig, admission: { admissionDate: Date }) =>
  billingStartMonth(config, schoolMonthKeyOf(new Date(admission.admissionDate)));

/** The billing cycle an invoice month falls in, billed from the admission's billing start. */
const invoicePeriodOf = (
  config: CycleConfig,
  billingMonth: string,
  admission: { admissionDate: Date },
): BillingPeriod => billingPeriodOf(config, billingMonth, billingStartOf(config, admission));

const toDate = (value: Date | string | undefined) => {
  if (!value) return new Date();
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return new Date();
  }
  return parsed;
};

const normalizeText = (value: string) => {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 20);
};

const asArray = <T>(value: unknown): T[] => {
  if (!Array.isArray(value)) return [];
  return value as T[];
};

const asObject = (value: unknown): GenericMap => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value as GenericMap;
};

const pickString = (value: unknown) => {
  return typeof value === "string" ? value : undefined;
};

const pickNumber = (value: unknown) => {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
};

const toFeeHeads = (value: unknown): FeeRuleHead[] => {
  return asArray<GenericMap>(value)
    .map((item) => ({
      headKey: pickString(item.headKey) || "other",
      label: pickString(item.label) || "",
      defaultAmount: roundCurrency(pickNumber(item.defaultAmount)),
      billingFrequency: pickString(item.billingFrequency) || "MONTHLY",
      ...(typeof item.chargeMonth === "number" && { chargeMonth: item.chargeMonth }),
      isOptional: Boolean(item.isOptional),
    }))
    .filter((item) => item.label);
};

const toAdmissionDocuments = (value: unknown) => {
  return asArray<GenericMap>(value)
    .map((item) => ({
      name: pickString(item.name) || "Document",
      url: pickString(item.url) || "",
      type: pickString(item.type),
      uploadedAt: toDate(pickString(item.uploadedAt)),
    }))
    .filter((item) => item.url);
};

const toReceiptLineItems = (value: unknown): ReceiptLineItem[] => {
  return asArray<GenericMap>(value)
    .map((item) => ({
      headKey: pickString(item.headKey) || "other",
      label: pickString(item.label) || "",
      amount: roundCurrency(pickNumber(item.amount)),
      lineType: (item.lineType === "discount" ? "discount" : "charge") as
        | "charge"
        | "discount",
    }))
    .filter((item) => item.label && item.amount >= 0);
};

const toSchoolSnapshot = (value: unknown) => {
  const snapshot = asObject(value);

  return {
    schoolName: pickString(snapshot.schoolName) || "Your School Name",
    schoolNamePrefix: pickString(snapshot.schoolNamePrefix),
    address: pickString(snapshot.address),
    phone: pickString(snapshot.phone),
    email: pickString(snapshot.email),
    pan: pickString(snapshot.pan),
    registrationNo: pickString(snapshot.registrationNo),
    logoUrl: pickString(snapshot.logoUrl),
    receiptFooter: pickString(snapshot.receiptFooter),
  };
};

const getDefaultRolePermissions: Record<string, string[]> = {
  principal: ["*"],
  admin: [
    "accounting:fee_rules:view",
    "accounting:fee_rules:manage",
    "accounting:admissions:create",
    "accounting:collections:create",
    "accounting:students:view",
    "accounting:settings:manage",
    "students:promote",
    "students:promote:reverse",
  ],
  viceprincipal: ["accounting:fee_rules:view", "accounting:students:view"],
  coordinator: ["accounting:fee_rules:view", "accounting:students:view"],
  teacher: ["accounting:students:view"],
  student: [],
  parent: [],
  accountant: [
    "accounting:fee_rules:view",
    "accounting:fee_rules:manage",
    "accounting:admissions:create",
    "accounting:collections:create",
    "accounting:students:view",
    "accounting:settings:manage",
    "students:promote",
  ],
  librarian: [],
};

const toLegacyFeeRule = (
  rule: any,
  classMap: Map<string, any>,
  batchMap: Map<string, any>,
) => {
  const classDoc = rule.classId ? classMap.get(rule.classId) : null;
  const sectionDoc = rule.sectionId ? classMap.get(rule.sectionId) : null;
  const batchDoc = rule.batchId ? batchMap.get(rule.batchId) : null;

  return {
    _id: rule.id,
    id: rule.id,
    classId: classDoc
      ? {
          _id: classDoc.id,
          id: classDoc.id,
          name: classDoc.name,
          grade: classDoc.grade,
        }
      : rule.classId,
    sectionId: sectionDoc
      ? {
          _id: sectionDoc.id,
          id: sectionDoc.id,
          name: sectionDoc.name,
        }
      : rule.sectionId || undefined,
    batchId: batchDoc
      ? {
          _id: batchDoc.id,
          id: batchDoc.id,
          name: batchDoc.name,
          academicYear: batchDoc.academicYear,
        }
      : rule.batchId || undefined,
    academicYear: rule.academicYear || undefined,
    admissionFee: rule.admissionFee,
    heads: toFeeHeads(rule.heads),
    isActive: rule.isActive,
    createdAt: rule.createdAt,
    updatedAt: rule.updatedAt,
  };
};

const toResolvedFeeRule = (rule: any) => {
  if (!rule) {
    return null;
  }

  return {
    id: rule.id,
    classId: rule.classId,
    sectionId: rule.sectionId || undefined,
    batchId: rule.batchId || undefined,
    academicYear: rule.academicYear || undefined,
    admissionFee: rule.admissionFee,
    heads: toFeeHeads(rule.heads),
  };
};

const toLegacyLedgerEntry = (entry: any) => {
  return {
    _id: entry.id,
    id: entry.id,
    entryType: entry.entryType,
    headKey: entry.headKey,
    description: entry.description,
    amount: entry.amount,
    runningBalance: entry.runningBalance,
    period: entry.period || undefined,
    entryDate: entry.entryDate,
    receiptId: entry.receiptId || undefined,
    metadata: entry.metadata || undefined,
  };
};

/**
 * Builds the API-facing balance view (period buckets + advance credit) from
 * raw ledger entries and allocation rows, using the shared derivation. Every
 * read endpoint funnels through this so the Student Ledger, Monthly Invoices,
 * Fee Bills and Collect Payment screens all show identical numbers.
 */
const buildAccountBalance = (entries: any[], allocations: any[]) => {
  const derived = deriveLedgerBalance({
    entries: entries.map((e: any) => ({
      entryType: e.entryType,
      amount: e.amount,
      period: e.period,
      metadata: e.metadata,
    })),
    allocations: allocations.map((a: any) => ({
      period: a.period,
      amount: a.amount,
    })),
  });

  // Cycle bills (quarterly etc.) record their last month on the charges.
  const coverageEndByPeriod = new Map<string, string>();
  for (const e of entries) {
    const end = e.metadata?.coverageEnd;
    if (e.entryType === "charge" && e.period && typeof end === "string" && end > e.period) {
      coverageEndByPeriod.set(e.period, end);
    }
  }

  const buckets = derived.buckets.map((b) => {
    const isAdmission = b.period === ADMISSION_PERIOD;
    const coverageEnd = coverageEndByPeriod.get(b.period);
    const isOpeningBalance = b.period === OPENING_BALANCE_PERIOD;
    let status: "not_billed" | "billed" | "partial" | "paid";
    if (b.charges <= 0) status = "not_billed";
    else if (b.paid <= 0) status = "billed";
    else if (b.due <= 0) status = "paid";
    else status = "partial";

    return {
      period: b.period,
      label: isAdmission
        ? "Admission"
        : isOpeningBalance
          ? "Opening Balance"
          : coverageEnd
            ? formatMonthRange(b.period, coverageEnd)
            : formatBillingMonth(b.period),
      isAdmission,
      charges: roundCurrency(b.charges),
      discounts: roundCurrency(b.discounts),
      paid: roundCurrency(b.paid),
      due: roundCurrency(b.due),
      status,
    };
  });

  return {
    currentBalance: derived.currentBalance,
    advanceCredit: derived.advanceCredit,
    buckets,
  };
};

const toLegacyReceipt = (
  receipt: any,
  liveSchool?: { schoolName: string; schoolNamePrefix: string | null; logoUrl: string | null },
) => {
  return {
    _id: receipt.id,
    id: receipt.id,
    receiptNo: receipt.receiptNo,
    paymentDate: receipt.paymentDate,
    paymentMethod: receipt.paymentMethod,
    openingBalance: receipt.openingBalance,
    totalCharges: receipt.totalCharges,
    totalDiscounts: receipt.totalDiscounts,
    totalPayable: receipt.totalPayable,
    amountPaid: receipt.amountPaid,
    closingBalance: receipt.closingBalance,
    lineItems: toReceiptLineItems(receipt.lineItems),
    schoolSnapshot: {
      ...toSchoolSnapshot(receipt.schoolSnapshot),
      ...(liveSchool && {
        schoolName: liveSchool.schoolName,
        schoolNamePrefix: liveSchool.schoolNamePrefix || "",
        logoUrl: liveSchool.logoUrl || "",
      }),
    },
    notes: receipt.notes || undefined,
    isVoided: Boolean(receipt.isVoided),
    voidedAt: receipt.voidedAt || undefined,
    voidReason: receipt.voidReason || undefined,
  };
};

class AccountingService {
  getPermissionsForRole(role: string, tokenPermissions?: string[]) {
    if (tokenPermissions && tokenPermissions.length > 0) {
      return tokenPermissions;
    }

    return getDefaultRolePermissions[role] || [];
  }

  hasAnyPermission(role: string, permissions: string[], required: string[]) {
    if (role === "principal" || permissions.includes("*")) {
      return true;
    }

    return required.some((permission) => permissions.includes(permission));
  }

  // ---------------------------------------------------------------------------
  // GL / double-entry helpers
  // ---------------------------------------------------------------------------

  private resolveGLAccountByCode(
    tx: any,
    code: string,
  ): Promise<{ id: string; name: string } | null> {
    return resolveGLAccountByCodeHelper(tx, code);
  }

  private generateGLVoucherNumber(tx: any, voucherType: string): Promise<string> {
    return generateGLVoucherNumberHelper(tx, voucherType);
  }

  /**
   * Creates the three possible GL journal entries for an admission event:
   *  JV-1 (always)  — DR Student Receivable, CR fee-income accounts per charge line
   *  JV-2 (if disc) — DR Discount/Contra-revenue, CR Student Receivable
   *  RV-1 (if paid) — DR Cash/Bank, CR Student Receivable
   *
   * All three are posted in the same DB transaction (tx) and reference the
   * admission as sourceType='admission' / sourceId=admissionId.
   * Silent no-op when GL accounts are missing (accounts not yet seeded),
   * so existing environments without the chart of accounts are not broken.
   */
  private async createAdmissionGLEntries(
    tx: any,
    params: {
      admissionId: string;
      admissionNo: string;
      studentId: string;
      studentName: string;
      charges: Array<{ headKey: string; label: string; amount: number }>;
      totalCharges: number;
      totalDiscounts: number;
      paymentAmount: number;
      paymentMethod: string;
      entryDate: Date;
      actorId: string;
      sourceType?: string;
      eventLabel?: string;
      referenceOverride?: string;
    },
  ): Promise<string[]> {
    const createdJournalEntryIds: string[] = [];
    const {
      admissionId,
      admissionNo,
      studentId,
      studentName,
      charges,
      totalCharges,
      totalDiscounts,
      paymentAmount,
      paymentMethod,
      entryDate,
      actorId,
    } = params;
    const sourceType = params.sourceType || "admission";
    const eventLabel = params.eventLabel || "Admission";
    const reference = params.referenceOverride || admissionNo;
    const fiscalYearId = await resolveCurrentFiscalYearId(tx);

    const arAccount = await this.resolveGLAccountByCode(
      tx,
      GL_CODE_STUDENT_RECEIVABLE,
    );
    if (!arAccount) return createdJournalEntryIds; // chart of accounts not seeded yet — skip silently

    // JV-1: Billing — raise the receivable against each income head.
    if (totalCharges > 0) {
      // Deduplicate / aggregate per income account code so we don't emit
      // zero-amount lines when headKeys map to the same GL code.
      const creditMap = new Map<string, { name: string; amount: number }>();
      for (const charge of charges) {
        if (charge.amount <= 0) continue;
        const code =
          HEAD_KEY_TO_INCOME_CODE[charge.headKey] ?? GL_CODE_OTHER_INCOME;
        const existing = creditMap.get(code);
        if (existing) {
          existing.amount = roundCurrency(existing.amount + charge.amount);
        } else {
          const account = await this.resolveGLAccountByCode(tx, code);
          if (account) {
            creditMap.set(code, { name: account.name, amount: charge.amount });
          }
        }
      }

      const creditLines = Array.from(creditMap.entries())
        .filter(([, v]) => v.amount > 0)
        .map(([code, v]) => ({ code, name: v.name, amount: v.amount }));

      if (creditLines.length > 0) {
        const billingVoucher = await this.generateGLVoucherNumber(tx, "JV");
        const lines: any[] = [
          {
            accountId: arAccount.id,
            debit: totalCharges,
            credit: 0,
            description: `${eventLabel} charges — ${admissionNo}`,
            partyType: "STUDENT",
            partyId: studentId,
            partyLabel: studentName,
          },
        ];

        for (const cl of creditLines) {
          const incomeAcc = await this.resolveGLAccountByCode(tx, cl.code);
          if (!incomeAcc) continue;
          lines.push({
            accountId: incomeAcc.id,
            debit: 0,
            credit: cl.amount,
            description: cl.name,
          });
        }

        const billingEntry = await tx.journalEntry.create({
          data: {
            voucherNumber: billingVoucher,
            voucherType: "JV",
            date: entryDate,
            memo: `${eventLabel} fee billing — ${studentName}`,
            narration: `${eventLabel} charges raised on ${admissionNo} for student ${studentName}`,
            reference,
            sourceType,
            sourceId: admissionId,
            isPosted: true,
            createdById: actorId,
            fiscalYearId,
            lines: { create: lines },
          },
        });
        createdJournalEntryIds.push(billingEntry.id);
      }
    }

    // JV-2: Discount — reduce receivable by the total discount.
    if (totalDiscounts > 0) {
      const discountAccount = await this.resolveGLAccountByCode(
        tx,
        GL_CODE_DISCOUNT_CONTRA,
      );
      if (discountAccount) {
        const discountVoucher = await this.generateGLVoucherNumber(tx, "JV");
        const discountEntry = await tx.journalEntry.create({
          data: {
            voucherNumber: discountVoucher,
            voucherType: "JV",
            date: entryDate,
            memo: `${eventLabel} discount — ${studentName}`,
            narration: `Discount/scholarship applied on ${admissionNo}`,
            reference,
            sourceType,
            sourceId: admissionId,
            isPosted: true,
            createdById: actorId,
            fiscalYearId,
            lines: {
              create: [
                {
                  accountId: discountAccount.id,
                  debit: totalDiscounts,
                  credit: 0,
                  description: `Discount — ${admissionNo}`,
                },
                {
                  accountId: arAccount.id,
                  debit: 0,
                  credit: totalDiscounts,
                  description: `Discount applied — ${admissionNo}`,
                  partyType: "STUDENT",
                  partyId: studentId,
                  partyLabel: studentName,
                },
              ],
            },
          },
        });
        createdJournalEntryIds.push(discountEntry.id);
      }
    }

    // RV-1: Receipt — record the cash/bank receipt against the receivable.
    if (paymentAmount > 0) {
      const cashBankCode = paymentMethodToGLCode(paymentMethod);
      const cashBankAccount = await this.resolveGLAccountByCode(
        tx,
        cashBankCode,
      );
      if (cashBankAccount) {
        const receiptVoucher = await this.generateGLVoucherNumber(tx, "RV");
        const paymentEntry = await tx.journalEntry.create({
          data: {
            voucherNumber: receiptVoucher,
            voucherType: "RV",
            date: entryDate,
            memo: `${eventLabel} payment — ${studentName}`,
            narration: `Payment received on ${admissionNo} via ${paymentMethod}`,
            reference,
            sourceType,
            sourceId: admissionId,
            isPosted: true,
            createdById: actorId,
            fiscalYearId,
            lines: {
              create: [
                {
                  accountId: cashBankAccount.id,
                  debit: paymentAmount,
                  credit: 0,
                  description: `Payment received — ${admissionNo}`,
                },
                {
                  accountId: arAccount.id,
                  debit: 0,
                  credit: paymentAmount,
                  description: `Payment against ${admissionNo}`,
                  partyType: "STUDENT",
                  partyId: studentId,
                  partyLabel: studentName,
                },
              ],
            },
          },
        });
        createdJournalEntryIds.push(paymentEntry.id);
      }
    }

    return createdJournalEntryIds;
  }

  /**
   * Creates GL entries for a fee collection event:
   *  JV-1 (if charges) — DR Student Receivable, CR income accounts
   *  JV-2 (if discount) — DR Discount Contra, CR Student Receivable
   *  RV-1 (if payment)  — DR Cash/Bank, CR Student Receivable
   */
  private async createCollectionGLEntries(
    tx: any,
    params: {
      admissionId: string;
      admissionNo: string;
      studentId: string;
      studentName: string;
      charges: Array<{ headKey: string; label: string; amount: number }>;
      totalCharges: number;
      totalDiscounts: number;
      paymentAmount: number;
      paymentMethod: string;
      entryDate: Date;
      actorId: string;
    },
  ): Promise<string[]> {
    // Reuse the JV/RV structure but tag the event correctly so reports can
    // distinguish admission-time billing from later fee collections.
    return this.createAdmissionGLEntries(tx, {
      ...params,
      sourceType: "collection",
      eventLabel: "Fee collection",
    });
  }

  // ---------------------------------------------------------------------------

  private getRuleSpecificityScore(
    rule: any,
    filters: { sectionId?: string; batchId?: string; academicYear?: string },
  ) {
    let score = 0;

    if (
      rule.sectionId &&
      filters.sectionId &&
      rule.sectionId === filters.sectionId
    )
      score += 8;
    else if (!rule.sectionId) score += 1;

    if (rule.batchId && filters.batchId && rule.batchId === filters.batchId)
      score += 8;
    else if (!rule.batchId) score += 1;

    if (
      rule.academicYear &&
      filters.academicYear &&
      rule.academicYear === filters.academicYear
    )
      score += 8;
    else if (!rule.academicYear) score += 1;

    return score;
  }

  private async findBestFeeRule(
    classId: string,
    filters: { sectionId?: string; batchId?: string; academicYear?: string },
    dbClient: any = accountingPrisma,
  ) {
    const rules = await dbClient.accountingFeeRule.findMany({
      where: {
        classId,
        isActive: true,
      },
      orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
    });

    if (rules.length === 0) {
      return null;
    }

    const exactOrFallback = rules.filter((rule: any) => {
      if (
        filters.sectionId &&
        rule.sectionId &&
        rule.sectionId !== filters.sectionId
      )
        return false;
      if (!filters.sectionId && rule.sectionId) return false;

      if (filters.batchId && rule.batchId && rule.batchId !== filters.batchId)
        return false;
      if (!filters.batchId && rule.batchId) return false;

      if (
        filters.academicYear &&
        rule.academicYear &&
        rule.academicYear !== filters.academicYear
      )
        return false;

      return true;
    });

    if (exactOrFallback.length === 0) {
      return null;
    }

    const sorted = exactOrFallback.sort((a: any, b: any) => {
      const scoreA = this.getRuleSpecificityScore(a, filters);
      const scoreB = this.getRuleSpecificityScore(b, filters);

      if (scoreA !== scoreB) {
        return scoreB - scoreA;
      }

      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    return sorted[0];
  }

  private ensureClassAndSection(
    classId: string,
    sectionId?: string,
    dbClient: any = accountingPrisma,
  ) {
    return ensureClassAndSectionHelper(classId, sectionId, dbClient);
  }

  private ensureBatch(batchId: string, dbClient: any = accountingPrisma) {
    return ensureBatchHelper(batchId, dbClient);
  }

  private async getClassAndBatchMaps(
    classIds: string[],
    batchIds: string[],
    dbClient: any = accountingPrisma,
  ) {
    const uniqueClassIds = [...new Set(classIds.filter(Boolean))];
    const uniqueBatchIds = [...new Set(batchIds.filter(Boolean))];

    const [classes, batches] = await Promise.all([
      uniqueClassIds.length
        ? dbClient.class.findMany({ where: { id: { in: uniqueClassIds } } })
        : Promise.resolve([]),
      uniqueBatchIds.length
        ? dbClient.batch.findMany({ where: { id: { in: uniqueBatchIds } } })
        : Promise.resolve([]),
    ]);

    return {
      classMap: new Map<string, any>(
        (classes || []).map((item: any) => [item.id, item] as [string, any]),
      ),
      batchMap: new Map<string, any>(
        (batches || []).map((item: any) => [item.id, item] as [string, any]),
      ),
    };
  }

  // The School row for the current tenant is created once, at provisioning
  // time (see backend/src/features/platform/provisioning.ts) — by the time
  // any authenticated request reaches here, it always exists.
  private async getOrCreateSchoolProfile(dbClient: any = accountingPrisma) {
    return dbClient.school.findUniqueOrThrow({
      where: { id: getCurrentSchoolId() },
    });
  }

  private generateAdmissionNo(dbClient: any = accountingPrisma) {
    return generateAdmissionNoHelper(dbClient);
  }

  private generateUniqueUsername(
    fullname: string,
    dbClient: any = accountingPrisma,
  ) {
    return generateUniqueUsernameHelper(fullname, dbClient);
  }

  private async generateReceiptNo(
    prefix: string,
    dbClient: any = accountingPrisma,
  ): Promise<string> {
    let attempts = 0;

    while (attempts < 10) {
      const rand = Math.floor(Math.random() * 900 + 100);
      const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const candidate = `${prefix}-${datePart}-${rand}`;
      const exists = await dbClient.accountingReceipt.findFirst({
        where: { receiptNo: candidate },
        select: { id: true },
      });

      if (!exists) {
        return candidate;
      }

      attempts += 1;
    }

    return `${prefix}-${Date.now()}`;
  }

  private buildLedgerFromLines(
    lines: AdmissionLineInput[],
    entryType: "charge" | "discount",
    openingBalance: number,
  ) {
    return buildLedgerFromLinesHelper(lines, entryType, openingBalance);
  }

  async getFeeRules(filters: FeeRuleFilters) {
    const where: GenericMap = {};

    if (filters.classId) where.classId = filters.classId;
    if (filters.sectionId) where.sectionId = filters.sectionId;
    if (filters.batchId) where.batchId = filters.batchId;
    if (filters.academicYear) where.academicYear = filters.academicYear;

    const rules = await accountingFeeRuleRepo.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
    });

    const { classMap, batchMap } = await this.getClassAndBatchMaps(
      rules.flatMap((rule: any) =>
        [rule.classId, rule.sectionId].filter(Boolean),
      ),
      rules.map((rule: any) => rule.batchId).filter(Boolean),
    );

    return {
      rules: rules.map((rule: any) =>
        toLegacyFeeRule(rule, classMap, batchMap),
      ),
      total: rules.length,
    };
  }

  async resolveFeeRule(filters: {
    classId: string;
    sectionId?: string;
    batchId?: string;
    academicYear?: string;
  }) {
    const rule = await this.findBestFeeRule(filters.classId, filters);
    return toResolvedFeeRule(rule);
  }

  async createFeeRule(input: FeeRuleInput, userId: string) {
    await feeHeadService.assertKeys((input.heads || []).map((h) => h.headKey));
    await this.ensureClassAndSection(input.classId, input.sectionId);

    if (input.batchId) {
      await this.ensureBatch(input.batchId);
    }

    const duplicate = await accountingFeeRuleRepo.findFirst({
      where: {
        classId: input.classId,
        sectionId: input.sectionId || null,
        batchId: input.batchId || null,
        academicYear: input.academicYear || null,
      },
      select: { id: true },
    });

    if (duplicate) {
      throw createServiceError(
        "Fee rule already exists for the selected class, section, batch and academic year",
        409,
      );
    }

    const fiscalYearId = await tryResolveCurrentFiscalYearId(accountingPrisma);

    const created = await accountingFeeRuleRepo.create({
      data: {
        classId: input.classId,
        sectionId: input.sectionId || null,
        batchId: input.batchId || null,
        academicYear: input.academicYear || null,
        fiscalYearId,
        admissionFee: roundCurrency(input.admissionFee),
        heads: (input.heads || []).map((head) => ({
          headKey: head.headKey,
          label: head.label,
          defaultAmount: roundCurrency(head.defaultAmount),
          billingFrequency: head.billingFrequency ?? "MONTHLY",
          ...(head.chargeMonth != null
            ? { chargeMonth: head.chargeMonth }
            : {}),
          isOptional: Boolean(head.isOptional),
        })),
        isActive: input.isActive ?? true,
        createdBy: userId,
        updatedBy: userId,
      },
    });

    const { classMap, batchMap } = await this.getClassAndBatchMaps(
      [created.classId, created.sectionId].filter(Boolean),
      [created.batchId].filter(Boolean),
    );

    return toLegacyFeeRule(created, classMap, batchMap);
  }

  async updateFeeRule(
    ruleId: string,
    input: FeeRuleUpdateInput,
    userId: string,
  ) {
    const existing = await accountingFeeRuleRepo.findUnique({
      where: { id: ruleId },
    });
    if (!existing) {
      throw createServiceError("Fee rule not found", 404);
    }
    if (input.heads) {
      await feeHeadService.assertKeys(
        input.heads.map((h) => h.headKey),
        toFeeHeads(existing.heads).map((h) => h.headKey),
      );
    }

    const classId = input.classId || existing.classId;
    const sectionId =
      input.sectionId === undefined
        ? existing.sectionId || undefined
        : input.sectionId;
    const batchId =
      input.batchId === undefined
        ? existing.batchId || undefined
        : input.batchId;
    const academicYear =
      input.academicYear === undefined
        ? existing.academicYear || undefined
        : input.academicYear;

    await this.ensureClassAndSection(classId, sectionId);
    if (batchId) {
      await this.ensureBatch(batchId);
    }

    const duplicate = await accountingFeeRuleRepo.findFirst({
      where: {
        id: { not: ruleId },
        classId,
        sectionId: sectionId || null,
        batchId: batchId || null,
        academicYear: academicYear || null,
      },
      select: { id: true },
    });

    if (duplicate) {
      throw createServiceError(
        "Another fee rule already exists for the selected class, section, batch and academic year",
        409,
      );
    }

    const updated = await accountingFeeRuleRepo.update({
      where: { id: ruleId },
      data: {
        classId,
        sectionId: sectionId || null,
        batchId: batchId || null,
        academicYear: academicYear || null,
        admissionFee:
          input.admissionFee !== undefined
            ? roundCurrency(input.admissionFee)
            : existing.admissionFee,
        heads:
          input.heads !== undefined
            ? input.heads.map((head) => ({
                headKey: head.headKey,
                label: head.label,
                defaultAmount: roundCurrency(head.defaultAmount),
                billingFrequency: head.billingFrequency ?? "MONTHLY",
                ...(head.chargeMonth != null
                  ? { chargeMonth: head.chargeMonth }
                  : {}),
                isOptional: Boolean(head.isOptional),
              }))
            : existing.heads,
        isActive: input.isActive ?? existing.isActive,
        updatedBy: userId,
      },
    });

    const { classMap, batchMap } = await this.getClassAndBatchMaps(
      [updated.classId, updated.sectionId].filter(Boolean),
      [updated.batchId].filter(Boolean),
    );

    return toLegacyFeeRule(updated, classMap, batchMap);
  }

  async listStudents(filters: {
    search?: string;
    classId?: string;
    sectionId?: string;
    batchId?: string;
    limit?: number;
    offset?: number;
    page?: number;
    dueOnly?: boolean;
  }) {
    const admissionsWhere: GenericMap = {
      status: "active",
    };

    if (filters.classId) admissionsWhere.classId = filters.classId;
    if (filters.sectionId) admissionsWhere.sectionId = filters.sectionId;
    if (filters.batchId) admissionsWhere.batchId = filters.batchId;
    if (filters.dueOnly) admissionsWhere.currentBalance = { gt: 0 };

    const admissions = await accountingAdmissionRepo.findMany({
      where: admissionsWhere,
      orderBy: [{ admissionDate: "desc" }, { createdAt: "desc" }],
    });

    const studentIds = [
      ...new Set(admissions.map((admission: any) => admission.studentUserId)),
    ];
    const students: any[] = studentIds.length
      ? await userRepo.findMany({
          where: {
            id: { in: studentIds },
          },
          select: {
            id: true,
            fullname: true,
            phone: true,
            email: true,
            username: true,
            role: true,
          },
        })
      : [];

    const studentMap = new Map<string, any>(
      students.map((student: any) => [student.id, student] as [string, any]),
    );

    const { classMap, batchMap } = await this.getClassAndBatchMaps(
      admissions.flatMap((admission: any) =>
        [admission.classId, admission.sectionId].filter(Boolean),
      ),
      admissions.map((admission: any) => admission.batchId).filter(Boolean),
    );

    const textSearch = filters.search?.toLowerCase().trim();

    const accountRows = admissions
      .map((admission: any) => {
        const student = studentMap.get(admission.studentUserId);
        if (!student) return null;

        const classDoc = classMap.get(admission.classId);
        const sectionDoc = admission.sectionId
          ? classMap.get(admission.sectionId)
          : null;
        const batchDoc = admission.batchId
          ? batchMap.get(admission.batchId)
          : null;

        const row = {
          admissionId: admission.id,
          _id: admission.id,
          admissionNo: admission.admissionNo,
          academicYear: admission.academicYear,
          admissionDate: admission.admissionDate,
          currentBalance: admission.currentBalance,
          totalCharges: admission.totalCharges,
          totalDiscounts: admission.totalDiscounts,
          totalPaid: admission.totalPaid,
          classId: admission.classId,
          className: classDoc?.name || "Unknown Class",
          sectionId: admission.sectionId || undefined,
          sectionName: sectionDoc?.name,
          batchId: admission.batchId || undefined,
          batchName: batchDoc?.name,
          student: {
            _id: student.id,
            id: student.id,
            fullname: student.fullname,
            phone: student.phone,
            email: student.email || undefined,
            username: student.username,
          },
        };

        if (!textSearch) return row;

        const searchable = [
          row.student.fullname,
          row.student.phone,
          row.student.email || "",
          row.student.username,
          row.admissionNo,
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(textSearch) ? row : null;
      })
      .filter(Boolean);

    const studentWhere: GenericMap = {
      role: "student",
    };

    if (textSearch) {
      studentWhere.OR = [
        { fullname: { contains: textSearch, mode: "insensitive" } },
        { phone: { contains: textSearch, mode: "insensitive" } },
        { email: { contains: textSearch, mode: "insensitive" } },
        { username: { contains: textSearch, mode: "insensitive" } },
      ];
    }

    const studentsList = await userRepo.findMany({
      where: studentWhere,
      orderBy: { fullname: "asc" },
      select: {
        id: true,
        fullname: true,
        phone: true,
        email: true,
        username: true,
      },
    });

    // Summary aggregates — computed over the FULL filtered set, not just the paginated
    // page, so dashboard KPIs stay accurate when callers ask for a small `limit`.
    let totalCharges = 0;
    let totalPaid = 0;
    let totalDiscounts = 0;
    let totalDue = 0;
    let cleared = 0;
    const groupBuckets = new Map<
      string,
      {
        classId: string;
        className: string;
        sectionId?: string;
        sectionName?: string;
        batchId?: string;
        batchName?: string;
        students: number;
        charged: number;
        paid: number;
        discounts: number;
        due: number;
      }
    >();

    for (const row of accountRows as any[]) {
      if (!row) continue;
      totalCharges += row.totalCharges || 0;
      totalPaid += row.totalPaid || 0;
      totalDiscounts += row.totalDiscounts || 0;
      const due = Math.max(0, row.currentBalance || 0);
      totalDue += due;
      if ((row.currentBalance || 0) <= 0) cleared += 1;

      const key = `${row.batchId || "_"}::${row.classId}::${row.sectionId || "_"}`;
      const bucket = groupBuckets.get(key);
      if (bucket) {
        bucket.students += 1;
        bucket.charged += row.totalCharges || 0;
        bucket.paid += row.totalPaid || 0;
        bucket.discounts += row.totalDiscounts || 0;
        bucket.due += due;
      } else {
        groupBuckets.set(key, {
          classId: row.classId,
          className: row.className,
          sectionId: row.sectionId,
          sectionName: row.sectionName,
          batchId: row.batchId,
          batchName: row.batchName,
          students: 1,
          charged: row.totalCharges || 0,
          paid: row.totalPaid || 0,
          discounts: row.totalDiscounts || 0,
          due,
        });
      }
    }

    const byClass = Array.from(groupBuckets.values()).sort((a, b) => {
      const ab = (a.batchName || "").localeCompare(b.batchName || "");
      if (ab !== 0) return ab;
      const ac = a.className.localeCompare(b.className);
      if (ac !== 0) return ac;
      return (a.sectionName || "").localeCompare(b.sectionName || "");
    });

    const totalAccountsAll = accountRows.length;
    const collectionRate =
      totalAccountsAll > 0 ? Math.round((cleared / totalAccountsAll) * 100) : 0;

    // Paginate the accounts payload when `limit` is supplied. Without a limit we keep
    // returning the full list for backwards compatibility with existing callers.
    const effectiveLimit = filters.limit;
    const effectiveOffset =
      filters.offset ??
      (filters.page && effectiveLimit
        ? (filters.page - 1) * effectiveLimit
        : 0);
    const paginatedAccounts = effectiveLimit
      ? accountRows.slice(effectiveOffset, effectiveOffset + effectiveLimit)
      : accountRows;

    return {
      accounts: paginatedAccounts,
      students: studentsList.map((student: any) => ({
        _id: student.id,
        id: student.id,
        fullname: student.fullname,
        phone: student.phone,
        email: student.email || undefined,
        username: student.username,
      })),
      totalAccounts: totalAccountsAll,
      totalStudents: studentsList.length,
      summary: {
        totalStudents: totalAccountsAll,
        totalCharges,
        totalPaid,
        totalDiscounts,
        totalDue,
        cleared,
        collectionRate,
      },
      byClass,
      pagination: {
        limit: effectiveLimit ?? totalAccountsAll,
        offset: effectiveOffset,
        page:
          effectiveLimit && effectiveLimit > 0
            ? Math.floor(effectiveOffset / effectiveLimit) + 1
            : 1,
        total: totalAccountsAll,
        totalPages:
          effectiveLimit && effectiveLimit > 0
            ? Math.max(1, Math.ceil(totalAccountsAll / effectiveLimit))
            : 1,
      },
    };
  }

  // Fiscal-year-scoped twin of listStudents' summary: that one reads each
  // admission's lifetime running totals, so it can't answer "what happened
  // in FY X" — this aggregates the ledger entries actually posted in that
  // fiscal year instead, reusing deriveLedgerBalance (per student) so the
  // charge/discount/payment sign conventions match the rest of accounting
  // exactly rather than being re-derived here.
  async getFeeCollectionSummary(filters: FeeCollectionSummaryFilters) {
    const where: GenericMap = {
      entryType: { in: ["charge", "discount", "payment", "refund"] },
    };
    if (filters.fiscalYearId) where.fiscalYearId = filters.fiscalYearId;

    const entries = await accountingLedgerEntryRepo.findMany({
      where,
      select: {
        studentUserId: true,
        entryType: true,
        amount: true,
        period: true,
        metadata: true,
      },
    });

    const byStudent = new Map<string, typeof entries>();
    for (const entry of entries) {
      const list = byStudent.get(entry.studentUserId) ?? [];
      list.push(entry);
      byStudent.set(entry.studentUserId, list);
    }

    let totalCharges = 0;
    let totalDiscounts = 0;
    let totalPaid = 0;
    let cleared = 0;

    for (const studentEntries of byStudent.values()) {
      const balance = deriveLedgerBalance({ entries: studentEntries, allocations: [] });
      totalCharges = roundCurrency(totalCharges + balance.totalCharges);
      totalDiscounts = roundCurrency(totalDiscounts + balance.totalDiscounts);
      totalPaid = roundCurrency(totalPaid + balance.totalPaid);
      if (balance.currentBalance <= 0.01) cleared += 1;
    }

    const totalStudents = byStudent.size;
    const totalDue = roundCurrency(totalCharges - totalDiscounts - totalPaid);
    const collectionRate = totalCharges > 0 ? Math.round((totalPaid / totalCharges) * 100) : 0;

    return {
      totalStudents,
      totalCharges,
      totalPaid,
      totalDiscounts,
      totalDue,
      cleared,
      collectionRate,
    };
  }

  async listAdmissionCandidates(search?: string, pendingOnly?: boolean, academicYear?: string) {
    const userWhere: GenericMap = { role: "student" };
    const trimmed = search?.toLowerCase().trim();
    if (trimmed) {
      userWhere.OR = [
        { fullname: { contains: trimmed, mode: "insensitive" } },
        { phone: { contains: trimmed, mode: "insensitive" } },
        { email: { contains: trimmed, mode: "insensitive" } },
        { username: { contains: trimmed, mode: "insensitive" } },
      ];
    }
    // pendingOnly: students created via MIS but not yet admitted (isActive=false)
    if (pendingOnly) {
      userWhere.isActive = false;
    }

    const users = await userRepo.findMany({
      where: userWhere,
      orderBy: { fullname: "asc" },
      select: {
        id: true,
        fullname: true,
        phone: true,
        email: true,
        username: true,
        isActive: true,
      },
    });

    if (!users.length) return [];

    const userIds = users.map((u: any) => u.id);
    const profiles = await studentProfileRepo.findMany({
      where: { userId: { in: userIds } },
      orderBy: { createdAt: "desc" },
      select: {
        userId: true,
        admissionNumber: true,
        academicYear: true,
        classId: true,
        sectionId: true,
        batchId: true,
      },
    });

    const profileMap = new Map<string, any>();
    for (const p of profiles) {
      if (!profileMap.has(p.userId)) profileMap.set(p.userId, p);
    }

    // Flag candidates who already have an active admission for the
    // academic year currently being admitted into, so the picker can
    // warn the operator up front instead of failing at final submit.
    const activeAdmissionMap = new Map<string, { batchId?: string | null }>();
    if (academicYear) {
      const activeAdmissions = await accountingAdmissionRepo.findMany({
        where: {
          studentUserId: { in: userIds },
          academicYear,
          status: "active",
        },
        select: { studentUserId: true, batchId: true },
      });
      for (const admission of activeAdmissions as any[]) {
        activeAdmissionMap.set(admission.studentUserId, {
          batchId: admission.batchId,
        });
      }
    }

    const allClassIds = profiles.flatMap((p: any) =>
      [p.classId, p.sectionId].filter(Boolean),
    );
    const allBatchIds = [
      ...profiles.map((p: any) => p.batchId).filter(Boolean),
      ...[...activeAdmissionMap.values()].map((a) => a.batchId).filter(Boolean),
    ];
    const { classMap, batchMap } = await this.getClassAndBatchMaps(
      allClassIds,
      allBatchIds as string[],
    );

    return users.map((u: any) => {
      const p = profileMap.get(u.id);
      const classDoc = p?.classId ? classMap.get(p.classId) : null;
      const sectionDoc = p?.sectionId ? classMap.get(p.sectionId) : null;
      const batchDoc = p?.batchId ? batchMap.get(p.batchId) : null;
      const activeAdmission = activeAdmissionMap.get(u.id);
      const activeAdmissionBatchDoc = activeAdmission?.batchId
        ? batchMap.get(activeAdmission.batchId)
        : null;
      return {
        _id: u.id,
        fullname: u.fullname,
        phone: u.phone,
        email: u.email || undefined,
        username: u.username,
        isActive: u.isActive,
        academicYear: p?.academicYear || undefined,
        classId: p?.classId || undefined,
        className: classDoc?.name || undefined,
        sectionId: p?.sectionId || undefined,
        sectionName: sectionDoc?.name || undefined,
        batchId: p?.batchId || undefined,
        batchName: batchDoc?.name || undefined,
        admissionNumber: p?.admissionNumber || undefined,
        alreadyAdmitted: Boolean(activeAdmission),
        admittedBatchName: activeAdmissionBatchDoc?.name || undefined,
      };
    });
  }

  async getStudentAccount(studentId: string, admissionId?: string) {
    const student = await userRepo.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        fullname: true,
        phone: true,
        email: true,
        username: true,
        role: true,
      },
    });

    if (!student || student.role !== "student") {
      throw createServiceError("Student not found", 404);
    }

    const admissionsHistory = await accountingAdmissionRepo.findMany({
      where: {
        studentUserId: studentId,
      },
      orderBy: [{ admissionDate: "desc" }, { createdAt: "desc" }],
    });

    const activeAdmission =
      (admissionId &&
        admissionsHistory.find((admission: any) => admission.id === admissionId)) ||
      admissionsHistory.find(
        (admission: any) => admission.status === "active",
      ) ||
      admissionsHistory[0] ||
      null;

    const { classMap, batchMap } = await this.getClassAndBatchMaps(
      admissionsHistory.flatMap((admission: any) =>
        [admission.classId, admission.sectionId].filter(Boolean),
      ),
      admissionsHistory
        .map((admission: any) => admission.batchId)
        .filter(Boolean),
    );

    let ledgerEntries: any[] = [];
    let receipts: any[] = [];
    let resolvedFeeRule: any = null;
    let allocations: any[] = [];

    if (activeAdmission) {
      [ledgerEntries, receipts, resolvedFeeRule, allocations] =
        await Promise.all([
          accountingLedgerEntryRepo.findMany({
            where: { admissionId: activeAdmission.id },
            orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
          }),
          accountingReceiptRepo.findMany({
            where: { admissionId: activeAdmission.id },
            orderBy: [{ paymentDate: "desc" }, { createdAt: "desc" }],
          }),
          this.resolveFeeRule({
            classId: activeAdmission.classId,
            sectionId: activeAdmission.sectionId || undefined,
            batchId: activeAdmission.batchId || undefined,
            academicYear: activeAdmission.academicYear,
          }),
          accountingPaymentAllocationRepo.findMany({
            where: { admissionId: activeAdmission.id },
          }),
        ]);
    }

    // Student-wide deposit history survives admission/year changes. Select only
    // fields intended for the student-facing account (no internal audit IDs).
    const dharautiTransactions = await accountingPrisma.dharautiTransaction.findMany({
      where: { studentUserId: studentId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, type: true, amount: true, runningBalance: true,
        description: true, isVoided: true, createdAt: true,
      },
    });
    const liveSchool = receipts.length ? await this.getOrCreateSchoolProfile() : undefined;
    const balance = buildAccountBalance(ledgerEntries, allocations);

    const mapAdmission = (admission: any) => {
      const classDoc = classMap.get(admission.classId);
      const sectionDoc = admission.sectionId
        ? classMap.get(admission.sectionId)
        : null;
      const batchDoc = admission.batchId
        ? batchMap.get(admission.batchId)
        : null;

      return {
        _id: admission.id,
        id: admission.id,
        admissionNo: admission.admissionNo,
        academicYear: admission.academicYear,
        batchId: batchDoc
          ? {
              _id: batchDoc.id,
              id: batchDoc.id,
              name: batchDoc.name,
            }
          : admission.batchId || undefined,
        admissionDate: admission.admissionDate,
        classId: classDoc
          ? {
              _id: classDoc.id,
              id: classDoc.id,
              name: classDoc.name,
            }
          : admission.classId,
        sectionId: sectionDoc
          ? {
              _id: sectionDoc.id,
              id: sectionDoc.id,
              name: sectionDoc.name,
            }
          : admission.sectionId || undefined,
        admissionFee: admission.admissionFee,
        totalCharges: admission.totalCharges,
        totalDiscounts: admission.totalDiscounts,
        totalPaid: admission.totalPaid,
        currentBalance: admission.currentBalance,
        notes: admission.notes || undefined,
        documents: toAdmissionDocuments(admission.documents),
        status: admission.status,
      };
    };

    return {
      student: {
        _id: student.id,
        id: student.id,
        fullname: student.fullname,
        phone: student.phone,
        email: student.email || undefined,
        username: student.username,
        role: student.role,
      },
      admission: activeAdmission ? mapAdmission(activeAdmission) : null,
      admissionsHistory: admissionsHistory.map((admission: any) => {
        const mapped = mapAdmission(admission);
        return {
          _id: mapped._id,
          id: mapped.id,
          admissionNo: mapped.admissionNo,
          academicYear: mapped.academicYear,
          admissionDate: mapped.admissionDate,
          classId: mapped.classId,
          sectionId: mapped.sectionId,
          currentBalance: mapped.currentBalance,
          status: mapped.status,
        };
      }),
      ledgerEntries: ledgerEntries.map(toLegacyLedgerEntry),
      receipts: receipts.map((receipt) => toLegacyReceipt(receipt, liveSchool)),
      resolvedFeeRule,
      balance,
      dharauti: {
        balance: dharautiTransactions[0]?.runningBalance ?? 0,
        transactions: dharautiTransactions,
      },
    };
  }

  async getSchoolProfile() {
    const profile = await this.getOrCreateSchoolProfile();

    return {
      _id: profile.id,
      id: profile.id,
      schoolName: profile.schoolName,
      schoolNamePrefix: profile.schoolNamePrefix || "",
      address: profile.address || "",
      phone: profile.phone || "",
      email: profile.email || "",
      pan: profile.pan || "",
      registrationNo: profile.registrationNo || "",
      logoUrl: profile.logoUrl || "",
      receiptPrefix: profile.receiptPrefix,
      receiptFooter: profile.receiptFooter || "",
      gradingScale: profile.gradingScale ?? null,
      shortName: profile.shortName || "",
      establishedYear: profile.establishedYear ?? null,
      motto: profile.motto || "",
      website: profile.website || "",
      secondaryPhone: profile.secondaryPhone || "",
      supportEmail: profile.supportEmail || "",
      timezone: profile.timezone || "Asia/Kathmandu",
      currency: profile.currency || "NPR",
      dateFormat: profile.dateFormat || "YYYY-MM-DD",
      language: profile.language || "en",
      calendarSystem: profile.calendarSystem,
      city: profile.city || "",
      state: profile.state || "",
      zipCode: profile.zipCode || "",
      country: profile.country || "Nepal",
      isSchoolNameSetup: (profile as unknown as { isSchoolNameSetup?: boolean }).isSchoolNameSetup ?? false,
      isPanNumberSetup: (profile as unknown as { isPanNumberSetup?: boolean }).isPanNumberSetup ?? false,
      isRegistrationSetup: (profile as unknown as { isRegistrationSetup?: boolean }).isRegistrationSetup ?? false,
    };
  }

  async updateSchoolProfile(data: SchoolProfileInput, userId: string) {
    const existing = await this.getOrCreateSchoolProfile() as unknown as {
      id: string;
      schoolName: string;
      schoolNamePrefix: string | null;
      pan: string;
      registrationNo: string;
      isSchoolNameSetup: boolean;
      isPanNumberSetup: boolean;
      isRegistrationSetup: boolean;
    };

    // Absolute lock — no one can change once setup (existing flag true)
    if (existing.isSchoolNameSetup && data.schoolName.trim() !== (existing.schoolName || "").trim()) {
      throw createServiceError("School name is already setup and cannot be changed", 403, [
        { field: "schoolName", message: "School name is locked after setup" },
      ]);
    }
    if (
      existing.isSchoolNameSetup &&
      data.schoolNamePrefix !== undefined &&
      data.schoolNamePrefix.trim() !== (existing.schoolNamePrefix || "").trim()
    ) {
      throw createServiceError("School name is already setup and cannot be changed", 403, [
        { field: "schoolNamePrefix", message: "School name is locked after setup" },
      ]);
    }
    if (existing.isPanNumberSetup && (data.pan?.trim() || "") !== (existing.pan || "").trim()) {
      throw createServiceError("PAN number is already setup and cannot be changed", 403, [
        { field: "pan", message: "PAN number is locked after setup" },
      ]);
    }
    if (existing.isRegistrationSetup && (data.registrationNo?.trim() || "") !== (existing.registrationNo || "").trim()) {
      throw createServiceError("Registration number is already setup and cannot be changed", 403, [
        { field: "registrationNo", message: "Registration number is locked after setup" },
      ]);
    }

    // Determine if this save should lock the fields (first non-empty)
    const shouldLockSchoolName = !existing.isSchoolNameSetup && !!data.schoolName.trim();
    const shouldLockPan = !existing.isPanNumberSetup && !!(data.pan?.trim());
    const shouldLockRegistration = !existing.isRegistrationSetup && !!(data.registrationNo?.trim());

    const updated = await accountingPrisma.school.update({
      where: { id: existing.id },
      data: {
        schoolName: data.schoolName,
        ...(data.schoolNamePrefix !== undefined && {
          schoolNamePrefix: data.schoolNamePrefix.trim() || null,
        }),
        address: data.address || "",
        phone: data.phone || "",
        email: data.email || "",
        pan: data.pan || "",
        registrationNo: data.registrationNo || "",
        logoUrl: data.logoUrl || "",
        receiptPrefix: data.receiptPrefix.trim().toUpperCase(),
        receiptFooter: data.receiptFooter || "",
        // Sort bands descending by `min` so consumers can rely on the order
        // (first match wins). Omit the field on update if not supplied so we
        // don't accidentally wipe an existing scale.
        ...(data.gradingScale
          ? {
              gradingScale: [...data.gradingScale].sort(
                (a, b) => b.min - a.min,
              ),
            }
          : {}),
        // New fields — address kept separate per design
        shortName: data.shortName?.trim() || null,
        establishedYear: data.establishedYear ?? null,
        motto: data.motto?.trim() || null,
        website: data.website?.trim() || null,
        secondaryPhone: data.secondaryPhone?.trim() || null,
        supportEmail: data.supportEmail?.trim().toLowerCase() || null,
        timezone: data.timezone?.trim() || undefined,
        currency: data.currency?.trim().toUpperCase() || undefined,
        dateFormat: data.dateFormat?.trim() || undefined,
        language: data.language?.trim().toLowerCase() || undefined,
        calendarSystem: data.calendarSystem,
        city: data.city?.trim() || null,
        state: data.state?.trim() || null,
        zipCode: data.zipCode?.trim() || null,
        country: data.country?.trim() || null,
        ...(shouldLockSchoolName ? { isSchoolNameSetup: true } : {}),
        ...(shouldLockPan ? { isPanNumberSetup: true } : {}),
        ...(shouldLockRegistration ? { isRegistrationSetup: true } : {}),
        updatedBy: userId,
      },
    });

    return {
      _id: updated.id,
      id: updated.id,
      schoolName: updated.schoolName,
      schoolNamePrefix: updated.schoolNamePrefix || "",
      address: updated.address || "",
      phone: updated.phone || "",
      email: updated.email || "",
      pan: updated.pan || "",
      registrationNo: updated.registrationNo || "",
      logoUrl: updated.logoUrl || "",
      receiptPrefix: updated.receiptPrefix,
      receiptFooter: updated.receiptFooter || "",
      gradingScale: updated.gradingScale ?? null,
      shortName: updated.shortName || "",
      establishedYear: updated.establishedYear ?? null,
      motto: updated.motto || "",
      website: updated.website || "",
      secondaryPhone: updated.secondaryPhone || "",
      supportEmail: updated.supportEmail || "",
      timezone: updated.timezone || "Asia/Kathmandu",
      currency: updated.currency || "NPR",
      dateFormat: updated.dateFormat || "YYYY-MM-DD",
      language: updated.language || "en",
      calendarSystem: updated.calendarSystem,
      city: updated.city || "",
      state: updated.state || "",
      zipCode: updated.zipCode || "",
      country: updated.country || "Nepal",
      isSchoolNameSetup: (updated as unknown as { isSchoolNameSetup?: boolean }).isSchoolNameSetup ?? false,
      isPanNumberSetup: (updated as unknown as { isPanNumberSetup?: boolean }).isPanNumberSetup ?? false,
      isRegistrationSetup: (updated as unknown as { isRegistrationSetup?: boolean }).isRegistrationSetup ?? false,
    };
  }

  async createAdmission(data: CreateAdmissionInput, userId: string) {
    await feeHeadService.assertKeys([...data.discounts, ...data.additionalCharges].map((l) => l.headKey));
    const result = await accountingPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      await this.ensureClassAndSection(data.classId, data.sectionId, tx);
      await this.ensureBatch(data.batchId, tx);

      let student: any;
      let generatedPassword: string | undefined;

      if (data.studentMode === "existing") {
        student = await tx.user.findUnique({
          where: { id: data.existingStudentId },
          select: {
            id: true,
            fullname: true,
            username: true,
            phone: true,
            email: true,
            role: true,
            isActive: true,
          },
        });

        if (!student || student.role !== "student") {
          throw createServiceError("Selected student not found", 404);
        }

        // Pending students (created via MIS with isActive=false) become active
        // once they are admitted through the accounting flow.
        if (student.isActive === false) {
          await tx.user.update({
            where: { id: student.id },
            data: { isActive: true },
          });
        }
      } else {
        const newStudent = data.newStudent!;

        const existingPhone = await tx.user.findFirst({
          where: { phone: newStudent.phone },
          select: { id: true },
        });

        if (existingPhone) {
          throw createServiceError(
            "A user with this phone already exists",
            409,
          );
        }

        if (newStudent.email) {
          const existingEmail = await tx.user.findFirst({
            where: { email: newStudent.email.toLowerCase() },
            select: { id: true },
          });

          if (existingEmail) {
            throw createServiceError(
              "A user with this email already exists",
              409,
            );
          }
        }

        const username = await this.generateUniqueUsername(
          newStudent.fullname,
          tx,
        );
        generatedPassword = newStudent.password || `${username}@123`;

        student = await tx.user.create({
          data: {
            fullname: newStudent.fullname,
            username,
            password: generatedPassword,
            phone: newStudent.phone,
            email: newStudent.email?.toLowerCase() || null,
            address: newStudent.address || null,
            role: "student",
            isActive: true,
          },
          select: {
            id: true,
            fullname: true,
            username: true,
            phone: true,
            email: true,
            role: true,
          },
        });
      }

      const existingAdmission = await tx.accountingAdmission.findFirst({
        where: {
          studentUserId: student.id,
          batchId: data.batchId,
          academicYear: data.academicYear,
          status: "active",
        },
        select: { id: true },
      });

      if (existingAdmission) {
        throw createServiceError(
          "Student already has an active admission in this batch and academic year",
          409,
        );
      }

      const resolvedRule = await this.findBestFeeRule(
        data.classId,
        {
          sectionId: data.sectionId,
          batchId: data.batchId,
          academicYear: data.academicYear,
        },
        tx,
      );

      const baseAdmissionFee =
        data.admissionFee !== undefined
          ? roundCurrency(data.admissionFee)
          : roundCurrency(resolvedRule?.admissionFee || 0);

      const additionalCharges = (data.additionalCharges || []).map((item) => ({
        ...item,
        amount: roundCurrency(item.amount),
      }));

      const discounts = (data.discounts || []).map((item) => ({
        ...item,
        amount: roundCurrency(item.amount),
      }));

      const charges: AdmissionLineInput[] = [
        {
          headKey: "admission",
          label: "Admission Fee",
          amount: baseAdmissionFee,
        },
        ...additionalCharges,
      ];

      // Scholarships are computed here, never trusted from the client, so they
      // carry their award id and consume one-time awards.
      const scholarship =
        data.studentMode === "existing"
          ? await scholarshipService.computeAdmissionDiscounts(tx, {
              studentUserId: student.id,
              admissionDate: toDate(data.admissionDate),
              charges,
              manualDiscounts: discounts,
              academicYear: data.academicYear,
              lock: true,
            })
          : null;
      const scholarshipLines = scholarship?.lines ?? [];

      const totalCharges = roundCurrency(
        charges.reduce((sum, item) => sum + roundCurrency(item.amount), 0),
      );
      const totalDiscounts = roundCurrency(
        discounts.reduce((sum, item) => sum + roundCurrency(item.amount), 0) +
          (scholarship?.total ?? 0),
      );
      const initialPaymentAmount = roundCurrency(
        data.initialPaymentAmount || 0,
      );

      const admissionNo = await this.generateAdmissionNo(tx);

      const admission = await tx.accountingAdmission.create({
        data: {
          studentUserId: student.id,
          classId: data.classId,
          sectionId: data.sectionId || null,
          batchId: data.batchId,
          academicYear: data.academicYear,
          admissionNo,
          admissionDate: toDate(data.admissionDate),
          feeRuleId: resolvedRule?.id || null,
          admissionFee: baseAdmissionFee,
          totalCharges: 0,
          totalDiscounts: 0,
          totalPaid: 0,
          currentBalance: 0,
          documents: (data.documents || []).map((doc) => ({
            name: doc.name,
            url: doc.url,
            type: doc.type,
            uploadedAt: new Date(),
          })),
          notes: data.notes || null,
          status: "active",
          createdBy: userId,
          updatedBy: userId,
        },
      });

      let runningBalance = 0;

      const chargeResult = this.buildLedgerFromLines(
        charges,
        "charge",
        runningBalance,
      );
      runningBalance = chargeResult.runningBalance;

      const discountResult = this.buildLedgerFromLines(
        discounts,
        "discount",
        runningBalance,
      );
      runningBalance = discountResult.runningBalance;

      const scholarshipEntries = scholarshipLines.map((line) => {
        runningBalance = roundCurrency(runningBalance - line.amount);
        return {
          entryType: "discount",
          headKey: line.headKey,
          description: `Scholarship: ${line.label}`,
          amount: line.amount,
          runningBalance,
          metadata: { source: "scholarship_admission", studentScholarshipId: line.awardId },
        };
      });

      let paymentEntry: any = null;
      if (initialPaymentAmount > 0) {
        runningBalance = roundCurrency(runningBalance - initialPaymentAmount);
        paymentEntry = {
          entryType: "payment",
          headKey: "other",
          description: "Initial payment",
          amount: initialPaymentAmount,
          runningBalance,
        };
      }

      const createdLedgerEntries: any[] = [];
      for (const entry of [
        ...chargeResult.entries,
        ...discountResult.entries,
        ...scholarshipEntries,
      ] as Array<{
        entryType: string;
        headKey: string;
        description: string;
        amount: number;
        runningBalance: number;
        metadata?: Record<string, unknown>;
      }>) {
        const createdEntry = await tx.accountingLedgerEntry.create({
          data: {
            admissionId: admission.id,
            studentUserId: student.id,
            classId: admission.classId,
            sectionId: admission.sectionId || null,
            batchId: admission.batchId || null,
            academicYear: admission.academicYear,
            entryType: entry.entryType,
            headKey: entry.headKey,
            description: entry.description,
            amount: entry.amount,
            runningBalance: entry.runningBalance,
            // Enrollment charges/discounts live in the one-time "admission"
            // bucket so they never mix with recurring monthly billing.
            period: ADMISSION_PERIOD,
            entryDate: admission.admissionDate,
            ...(entry.metadata && { metadata: entry.metadata }),
            createdBy: userId,
            fiscalYearId,
          },
        });

        createdLedgerEntries.push(createdEntry);
      }

      for (const [awardId, used] of scholarship?.oneTimeUsage ?? []) {
        await scholarshipService.recordOneTimeUsage(tx, awardId, used);
      }

      let paymentLedgerEntry: any = null;
      if (paymentEntry) {
        paymentLedgerEntry = await tx.accountingLedgerEntry.create({
          data: {
            admissionId: admission.id,
            studentUserId: student.id,
            classId: admission.classId,
            sectionId: admission.sectionId || null,
            batchId: admission.batchId || null,
            academicYear: admission.academicYear,
            entryType: paymentEntry.entryType,
            headKey: paymentEntry.headKey,
            description: paymentEntry.description,
            amount: paymentEntry.amount,
            runningBalance: paymentEntry.runningBalance,
            entryDate: admission.admissionDate,
            createdBy: userId,
            fiscalYearId,
          },
        });

        // Allocate the initial payment to the admission bucket. Anything beyond
        // the net enrollment charge stays as advance credit (no allocation row),
        // to be auto-consumed by the first monthly bill.
        const admissionNet = roundCurrency(totalCharges - totalDiscounts);
        const allocated = Math.min(initialPaymentAmount, Math.max(0, admissionNet));
        if (allocated > 0) {
          await tx.accountingPaymentAllocation.create({
            data: {
              admissionId: admission.id,
              studentUserId: student.id,
              paymentEntryId: paymentLedgerEntry.id,
              period: ADMISSION_PERIOD,
              amount: allocated,
              createdBy: userId,
            },
          });
        }
      }

      let createdReceipt: any = null;
      if (initialPaymentAmount > 0) {
        const schoolProfile = await this.getOrCreateSchoolProfile(tx);
        const receiptNo = await this.generateReceiptNo(
          schoolProfile.receiptPrefix,
          tx,
        );

        const receipt = await tx.accountingReceipt.create({
          data: {
            receiptNo,
            admissionId: admission.id,
            studentUserId: student.id,
            paymentDate: admission.admissionDate,
            paymentMethod: data.initialPaymentMethod || "cash",
            openingBalance: roundCurrency(totalCharges - totalDiscounts),
            totalCharges: 0,
            totalDiscounts: 0,
            totalPayable: roundCurrency(totalCharges - totalDiscounts),
            amountPaid: initialPaymentAmount,
            closingBalance: runningBalance,
            lineItems: [],
            schoolSnapshot: {
              schoolName: schoolProfile.schoolName,
              schoolNamePrefix: schoolProfile.schoolNamePrefix || undefined,
              address: schoolProfile.address || undefined,
              phone: schoolProfile.phone || undefined,
              email: schoolProfile.email || undefined,
              pan: schoolProfile.pan || undefined,
              registrationNo: schoolProfile.registrationNo || undefined,
              logoUrl: schoolProfile.logoUrl || undefined,
              receiptFooter: schoolProfile.receiptFooter || undefined,
            },
            notes: data.notes || null,
            createdBy: userId,
            fiscalYearId,
          },
        });

        createdReceipt = toLegacyReceipt(receipt);

        if (paymentLedgerEntry) {
          await tx.accountingLedgerEntry.update({
            where: { id: paymentLedgerEntry.id },
            data: { receiptId: receipt.id },
          });
        }
      }

      const updatedAdmission = await tx.accountingAdmission.update({
        where: { id: admission.id },
        data: {
          totalCharges,
          totalDiscounts,
          totalPaid: initialPaymentAmount,
          currentBalance: runningBalance,
          updatedBy: userId,
        },
      });

      // Sync StudentProfile so MIS sees the student as enrolled. For pending
      // students this flips status INACTIVE→ACTIVE and stamps the class/section/
      // batch/academic year; for brand-new students it creates the profile that
      // didn't exist yet.
      const studentProfile = await tx.studentProfile.upsert({
        where: { userId: student.id },
        update: {
          admissionNumber: updatedAdmission.admissionNo,
          academicYear: updatedAdmission.academicYear,
          classId: updatedAdmission.classId,
          sectionId: updatedAdmission.sectionId || null,
          batchId: updatedAdmission.batchId || null,
          admissionDate: updatedAdmission.admissionDate,
          joinedOn: updatedAdmission.admissionDate,
          // Upper-cased to match the MIS contract (student-records.service.ts
          // mapStudentStatusToDb); attendance and dashboard reads compare
          // StudentProfile.status case-sensitively against "ACTIVE".
          status: "ACTIVE",
          updatedBy: userId,
        },
        create: {
          userId: student.id,
          admissionNumber: updatedAdmission.admissionNo,
          academicYear: updatedAdmission.academicYear,
          classId: updatedAdmission.classId,
          sectionId: updatedAdmission.sectionId || null,
          batchId: updatedAdmission.batchId || null,
          admissionDate: updatedAdmission.admissionDate,
          joinedOn: updatedAdmission.admissionDate,
          // Upper-cased to match the MIS contract (student-records.service.ts
          // mapStudentStatusToDb); attendance and dashboard reads compare
          // StudentProfile.status case-sensitively against "ACTIVE".
          status: "ACTIVE",
          createdBy: userId,
          updatedBy: userId,
        },
      });

      // Record the admission on the student's timeline so the event is visible
      // beyond the accounting module (student records, parent portal, etc.).
      await tx.studentTimelineEntry.create({
        data: {
          studentId: studentProfile.id,
          title: `Admission — ${updatedAdmission.admissionNo}`,
          description: `Admitted for academic year ${updatedAdmission.academicYear}.`,
          entryType: "admission",
          category: "academic",
          priority: "normal",
          occurredAt: updatedAdmission.admissionDate,
          visibleToGuardian: true,
          metadata: {
            admissionId: updatedAdmission.id,
            admissionNo: updatedAdmission.admissionNo,
            classId: updatedAdmission.classId,
            sectionId: updatedAdmission.sectionId || null,
            batchId: updatedAdmission.batchId || null,
            academicYear: updatedAdmission.academicYear,
          },
          createdBy: userId,
        },
      });

      // Post the double-entry GL journal entries for this admission event.
      await this.createAdmissionGLEntries(tx, {
        admissionId: admission.id,
        admissionNo: updatedAdmission.admissionNo,
        studentId: student.id,
        studentName: student.fullname,
        charges,
        totalCharges,
        totalDiscounts,
        paymentAmount: initialPaymentAmount,
        paymentMethod: data.initialPaymentMethod || "cash",
        entryDate: toDate(data.admissionDate),
        actorId: userId,
      });

      return {
        admission: {
          _id: updatedAdmission.id,
          id: updatedAdmission.id,
          admissionNo: updatedAdmission.admissionNo,
          currentBalance: updatedAdmission.currentBalance,
        },
        createdReceipt,
        scholarshipDiscounts: scholarshipLines.map((line) => ({
          headKey: line.headKey,
          label: line.label,
          amount: line.amount,
        })),
        student: {
          id: student.id,
          _id: student.id,
          fullname: student.fullname,
          username: student.username,
          phone: student.phone,
          email: student.email || undefined,
        },
        generatedPassword,
      };
    });

    await this.syncInitialEnrollment(result.student.id, data, userId);
    await installmentService.rebuildQuietly([result.admission.id]);

    return result;
  }

  // Best-effort: records this admission in the StudentEnrollment layer so the
  // Academics browse view (Course -> class -> roster) picks the student up.
  // Runs after the admission transaction commits — enrollment lives in its own
  // transaction (see EnrollmentRepository.createAndActivate) so it can't be
  // joined atomically with the one above. Never blocks admission: schools that
  // haven't set up a default academic year, or whose class/batch predates the
  // Course structure, still get a normal admission with the legacy
  // StudentProfile cache write — the only thing that doesn't happen is the new
  // StudentEnrollment row.
  private async syncInitialEnrollment(
    studentUserId: string,
    data: CreateAdmissionInput,
    actorId: string,
  ) {
    try {
      const defaultYear = await academicYearRepository.findDefaultYear();
      if (!defaultYear) return;

      await enrollmentService.createInitialEnrollment(
        {
          studentUserId,
          batchId: data.batchId,
          classId: data.classId,
          sectionId: data.sectionId || undefined,
          academicYearId: defaultYear.id,
        },
        actorId,
      );
    } catch (error) {
      logServerError("accounting.createAdmission.syncInitialEnrollment", error, {
        studentUserId,
        batchId: data.batchId,
        classId: data.classId,
      });
    }
  }

  async recordCollection(data: CreateCollectionInput, userId: string) {
    await feeHeadService.assertKeys(data.charges.map((l) => l.headKey));
    return accountingPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      const student = await tx.user.findUnique({
        where: { id: data.studentUserId },
        select: {
          id: true,
          fullname: true,
          phone: true,
          role: true,
        },
      });

      if (!student || student.role !== "student") {
        throw createServiceError("Student not found", 404);
      }

      const admissionRef = await tx.accountingAdmission.findFirst({
        where: {
          studentUserId: data.studentUserId,
          status: "active",
        },
        orderBy: [{ admissionDate: "desc" }, { createdAt: "desc" }],
        select: { id: true },
      });

      if (!admissionRef) {
        throw createServiceError(
          "No active admission found for this student",
          404,
        );
      }

      // Row-level lock: hold this admission row for the rest of the
      // transaction so a concurrent recordCollection/voidCollection on the
      // same student can't also read currentBalance before we commit and
      // silently overwrite our update (lost-update race).
      await tx.$queryRaw`SELECT id FROM "AccountingAdmission" WHERE id = ${admissionRef.id} FOR UPDATE`;

      const admission = await tx.accountingAdmission.findUnique({
        where: { id: admissionRef.id },
      });

      if (!admission) {
        throw createServiceError(
          "No active admission found for this student",
          404,
        );
      }

      const charges = (data.charges || []).map((item) => ({
        ...item,
        amount: roundCurrency(item.amount),
      }));
      const discountAmount = roundCurrency(data.discountAmount || 0);
      const amountPaid = roundCurrency(data.amountPaid || 0);

      const totalCharges = roundCurrency(
        charges.reduce((sum, line) => sum + line.amount, 0),
      );
      const totalDiscounts = discountAmount;
      const totalPayable = roundCurrency(
        admission.currentBalance + totalCharges - totalDiscounts,
      );

      // Allocation target: explicit allocationTarget wins, else the legacy
      // billingMonth (sent by the per-month Pay modal) is used as the target,
      // else "auto" (oldest-unpaid first). Overpayment is no longer rejected —
      // any excess becomes advance credit on the account.
      const target: string =
        data.allocationTarget || data.billingMonth || "auto";
      // Ad-hoc charges/discounts raised in this collection belong to a real
      // bucket: the chosen month, else the current calendar month.
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      const chargePeriod =
        data.billingMonth ||
        (target !== "auto" && target !== "admission" ? target : currentMonth);

      let runningBalance = admission.currentBalance;

      const chargeResult = this.buildLedgerFromLines(
        charges,
        "charge",
        runningBalance,
      );
      runningBalance = chargeResult.runningBalance;

      const discountEntries: AdmissionLineInput[] =
        discountAmount > 0
          ? [
              {
                headKey: "other" as any,
                label: "Discount",
                amount: discountAmount,
              },
            ]
          : [];

      const discountResult = this.buildLedgerFromLines(
        discountEntries,
        "discount",
        runningBalance,
      );
      runningBalance = discountResult.runningBalance;

      let paymentEntry: any = null;
      if (amountPaid > 0) {
        runningBalance = roundCurrency(runningBalance - amountPaid);
        paymentEntry = {
          entryType: "payment",
          headKey: "other",
          description: data.billingMonth
            ? `Payment received for ${formatBillingMonth(data.billingMonth)}`
            : "Payment received",
          amount: amountPaid,
          runningBalance,
          metadata: data.billingMonth
            ? { billingMonth: data.billingMonth, source: "collection" }
            : null,
        };
      }

      // IDs captured so a later void can find/reverse exactly these rows via
      // their receiptId stamp below (only set once a receipt actually exists).
      const chargeDiscountEntryIds: string[] = [];
      for (const entry of [
        ...chargeResult.entries,
        ...discountResult.entries,
      ]) {
        const created = await tx.accountingLedgerEntry.create({
          data: {
            admissionId: admission.id,
            studentUserId: admission.studentUserId,
            classId: admission.classId,
            sectionId: admission.sectionId || null,
            batchId: admission.batchId || null,
            academicYear: admission.academicYear,
            entryType: entry.entryType,
            headKey: entry.headKey,
            description: entry.description,
            amount: entry.amount,
            runningBalance: entry.runningBalance,
            period: chargePeriod,
            entryDate: new Date(),
            createdBy: userId,
            fiscalYearId,
          },
        });
        chargeDiscountEntryIds.push(created.id);
      }

      let paymentLedgerEntry: any = null;
      if (paymentEntry) {
        paymentLedgerEntry = await tx.accountingLedgerEntry.create({
          data: {
            admissionId: admission.id,
            studentUserId: admission.studentUserId,
            classId: admission.classId,
            sectionId: admission.sectionId || null,
            batchId: admission.batchId || null,
            academicYear: admission.academicYear,
            entryType: paymentEntry.entryType,
            headKey: paymentEntry.headKey,
            description: paymentEntry.description,
            amount: paymentEntry.amount,
            runningBalance: paymentEntry.runningBalance,
            entryDate: new Date(),
            createdBy: userId,
            fiscalYearId,
            ...(paymentEntry.metadata ? { metadata: paymentEntry.metadata } : {}),
          },
        });
      }

      let createdReceipt: any = null;
      if (amountPaid > 0) {
        const schoolProfile = await this.getOrCreateSchoolProfile(tx);
        const receiptNo = await this.generateReceiptNo(
          schoolProfile.receiptPrefix,
          tx,
        );

        const lineItems: ReceiptLineItem[] = [
          ...charges.map((line) => ({
            headKey: line.headKey,
            label: line.label,
            amount: line.amount,
            lineType: "charge" as const,
          })),
          ...(discountAmount > 0
            ? [
                {
                  headKey: "other",
                  label: "Discount",
                  amount: discountAmount,
                  lineType: "discount" as const,
                },
              ]
            : []),
        ];

        const receipt = await tx.accountingReceipt.create({
          data: {
            receiptNo,
            admissionId: admission.id,
            studentUserId: admission.studentUserId,
            paymentDate: new Date(),
            paymentMethod: data.paymentMethod || "cash",
            openingBalance: admission.currentBalance,
            totalCharges,
            totalDiscounts,
            totalPayable,
            amountPaid,
            closingBalance: runningBalance,
            lineItems,
            schoolSnapshot: {
              schoolName: schoolProfile.schoolName,
              schoolNamePrefix: schoolProfile.schoolNamePrefix || undefined,
              address: schoolProfile.address || undefined,
              phone: schoolProfile.phone || undefined,
              email: schoolProfile.email || undefined,
              pan: schoolProfile.pan || undefined,
              registrationNo: schoolProfile.registrationNo || undefined,
              logoUrl: schoolProfile.logoUrl || undefined,
              receiptFooter: schoolProfile.receiptFooter || undefined,
            },
            notes: data.notes || null,
            createdBy: userId,
            fiscalYearId,
          },
        });

        createdReceipt = toLegacyReceipt(receipt);

        // Stamp every ledger entry this collection created (charges, discount,
        // and the payment) with the receipt so voidCollection can later find
        // exactly this event's rows and nothing else.
        const thisEventEntryIds = [
          ...chargeDiscountEntryIds,
          ...(paymentLedgerEntry ? [paymentLedgerEntry.id] : []),
        ];
        if (thisEventEntryIds.length > 0) {
          await tx.accountingLedgerEntry.updateMany({
            where: { id: { in: thisEventEntryIds } },
            data: { receiptId: receipt.id },
          });
        }
      }

      // Allocate this payment to period buckets. Load the freshly-written
      // ledger + existing allocations, derive each bucket's outstanding due
      // (this payment is not yet allocated), then split the payment via the
      // shared planner. Whatever isn't allocated becomes advance credit.
      const allEntries = await tx.accountingLedgerEntry.findMany({
        where: { admissionId: admission.id },
      });
      const existingAllocations =
        await tx.accountingPaymentAllocation.findMany({
          where: { admissionId: admission.id },
        });
      const derived = deriveLedgerBalance({
        entries: allEntries.map((e: any) => ({
          entryType: e.entryType,
          amount: e.amount,
          period: e.period,
          metadata: e.metadata,
        })),
        allocations: existingAllocations.map((a: any) => ({
          period: a.period,
          amount: a.amount,
        })),
      });

      if (paymentLedgerEntry && amountPaid > 0) {
        const { allocations } = planAllocations({
          amount: amountPaid,
          buckets: derived.buckets,
          target,
        });
        for (const alloc of allocations) {
          await tx.accountingPaymentAllocation.create({
            data: {
              admissionId: admission.id,
              studentUserId: admission.studentUserId,
              paymentEntryId: paymentLedgerEntry.id,
              period: alloc.period,
              amount: alloc.amount,
              createdBy: userId,
            },
          });
        }
      }

      // Aggregates are written authoritatively from the derivation (allocation
      // rows don't change totals, so `derived` is already final).
      const updatedAdmission = await tx.accountingAdmission.update({
        where: {
          id: admission.id,
        },
        data: {
          totalCharges: derived.totalCharges,
          totalDiscounts: derived.totalDiscounts,
          totalPaid: derived.totalPaid,
          currentBalance: derived.currentBalance,
          updatedBy: userId,
        },
      });

      // Post double-entry GL journal entries for this collection event.
      const glJournalEntryIds = await this.createCollectionGLEntries(tx, {
        admissionId: admission.id,
        admissionNo: updatedAdmission.admissionNo,
        studentId: student.id,
        studentName: student.fullname,
        charges,
        totalCharges,
        totalDiscounts,
        paymentAmount: amountPaid,
        paymentMethod: data.paymentMethod || "cash",
        entryDate: new Date(),
        actorId: userId,
      });

      // Record which JVs this collection posted so voidCollection can
      // reverse exactly those later.
      if (createdReceipt && glJournalEntryIds.length > 0) {
        await tx.accountingReceipt.update({
          where: { id: createdReceipt.id },
          data: { glJournalEntryIds },
        });
      }

      return {
        admission: {
          _id: updatedAdmission.id,
          id: updatedAdmission.id,
          admissionNo: updatedAdmission.admissionNo,
          currentBalance: updatedAdmission.currentBalance,
        },
        createdReceipt,
        receipt: createdReceipt,
      };
    });
  }

  /**
   * Fully reverses a fee-collection receipt: the charge/discount/payment
   * ledger entries it created, the fund allocations that payment funded (even
   * ones a later monthly bill drew from it as advance), the admission's
   * aggregate balance, and the GL journal entries posted for it. Nothing is
   * deleted — every reversal is a new, clearly-marked entry, so the original
   * mistake and its correction both stay in the audit trail.
   *
   * This is a VOID, not a refund: it's for undoing a data-entry mistake
   * (wrong student, wrong amount) discovered soon after, not for returning
   * money that was legitimately collected. A receipt can only be voided once.
   */
  async voidCollection(receiptId: string, userId: string, reason?: string) {
    return accountingPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      const receipt = await tx.accountingReceipt.findUnique({
        where: { id: receiptId },
      });
      if (!receipt) {
        throw createServiceError("Receipt not found", 404);
      }
      if (receipt.isVoided) {
        throw createServiceError("Receipt is already voided", 400);
      }

      // Row-level lock: same rationale as recordCollection — block a
      // concurrent collect/void on this admission until we commit, so
      // currentBalance can't be read stale and lost-updated.
      await tx.$queryRaw`SELECT id FROM "AccountingAdmission" WHERE id = ${receipt.admissionId} FOR UPDATE`;

      const admission = await tx.accountingAdmission.findUnique({
        where: { id: receipt.admissionId },
      });
      if (!admission) {
        throw createServiceError("Admission not found for this receipt", 404);
      }

      // Entries this exact collection created — charges, discount, payment —
      // via the receiptId stamp recordCollection sets on all of them. Older
      // receipts predating that stamp will only surface their payment entry
      // here (it was always stamped); the reversal below still nets out
      // correctly for whatever it can find.
      const originalEntries: any[] = await tx.accountingLedgerEntry.findMany({
        where: { receiptId: receipt.id, admissionId: admission.id },
        orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
      });
      if (originalEntries.length === 0) {
        throw createServiceError(
          "No ledger entries found for this receipt — nothing to void",
          400,
        );
      }

      let runningBalance = admission.currentBalance;
      const reversalIdByOriginalId = new Map<string, string>();

      for (const original of originalEntries) {
        let reversalAmount: number;
        let balanceDelta: number; // signed effect on currentBalance
        let reversalMetadata: Record<string, unknown> | undefined;

        if (original.entryType === "charge") {
          reversalAmount = -original.amount;
          balanceDelta = -original.amount;
        } else if (original.entryType === "discount") {
          reversalAmount = -Math.abs(original.amount);
          balanceDelta = Math.abs(original.amount);
          reversalMetadata = { void: true, voidsEntryId: original.id };
        } else if (original.entryType === "payment") {
          reversalAmount = -Math.abs(original.amount);
          balanceDelta = Math.abs(original.amount);
          reversalMetadata = { void: true, voidsEntryId: original.id };
        } else {
          continue;
        }

        runningBalance = roundCurrency(runningBalance + balanceDelta);

        const reversal = await tx.accountingLedgerEntry.create({
          data: {
            admissionId: admission.id,
            studentUserId: original.studentUserId,
            classId: original.classId,
            sectionId: original.sectionId || null,
            batchId: original.batchId || null,
            academicYear: original.academicYear,
            entryType: original.entryType,
            headKey: original.headKey,
            description: `Void: reversal of "${original.description}" (receipt ${receipt.receiptNo})`,
            amount: reversalAmount,
            runningBalance,
            period: original.period,
            entryDate: new Date(),
            receiptId: receipt.id,
            createdBy: userId,
            fiscalYearId,
            ...(reversalMetadata ? { metadata: reversalMetadata } : {}),
          },
        });
        reversalIdByOriginalId.set(original.id, reversal.id);

        // Flag the original so autoConsumeAdvance / reconcile.ts never treat
        // its cash as still available — deriveLedgerBalance nets the pair via
        // the reversal's `void` flag regardless of this, so history/reporting
        // is unaffected.
        if (original.entryType === "payment") {
          await tx.accountingLedgerEntry.update({
            where: { id: original.id },
            data: {
              metadata: {
                ...(original.metadata as Record<string, unknown> | null),
                voided: true,
              },
            },
          });
        }
      }

      // Reverse this payment's fund allocations bucket-for-bucket, including
      // any created later by autoConsumeAdvance drawing on its advance —
      // pointed at the new payment-reversal entry so the allocation graph's
      // paymentEntryId always references a real ledger row.
      const originalPayment = originalEntries.find((e) => e.entryType === "payment");
      if (originalPayment) {
        const reversalPaymentId = reversalIdByOriginalId.get(originalPayment.id);
        const originalAllocations = await tx.accountingPaymentAllocation.findMany({
          where: { paymentEntryId: originalPayment.id },
        });
        for (const alloc of originalAllocations) {
          await tx.accountingPaymentAllocation.create({
            data: {
              admissionId: admission.id,
              studentUserId: admission.studentUserId,
              paymentEntryId: reversalPaymentId,
              period: alloc.period,
              amount: -alloc.amount,
              createdBy: userId,
            },
          });
        }
      }

      // Recompute aggregates from the full, now-reversed ledger — the same
      // derivation recordCollection uses, so the two never disagree.
      const allEntries = await tx.accountingLedgerEntry.findMany({
        where: { admissionId: admission.id },
      });
      const allAllocations = await tx.accountingPaymentAllocation.findMany({
        where: { admissionId: admission.id },
      });
      const derived = deriveLedgerBalance({
        entries: allEntries.map((e: any) => ({
          entryType: e.entryType,
          amount: e.amount,
          period: e.period,
          metadata: e.metadata,
        })),
        allocations: allAllocations.map((a: any) => ({
          period: a.period,
          amount: a.amount,
        })),
      });

      const updatedAdmission = await tx.accountingAdmission.update({
        where: { id: admission.id },
        data: {
          totalCharges: derived.totalCharges,
          totalDiscounts: derived.totalDiscounts,
          totalPaid: derived.totalPaid,
          currentBalance: derived.currentBalance,
          updatedBy: userId,
        },
      });

      // Reverse the GL journal entries this collection posted — same
      // flip-debit-credit recipe as GeneralLedgerService.reverseJournalEntry
      // (duplicated locally: accounting posts JVs directly via Prisma rather
      // than through the general-ledger feature, and features don't cross-import).
      const journalIds: string[] = Array.isArray(receipt.glJournalEntryIds)
        ? (receipt.glJournalEntryIds as string[])
        : [];
      for (const journalId of journalIds) {
        const original = await tx.journalEntry.findUnique({
          where: { id: journalId },
          include: { lines: true },
        });
        if (!original || original.isReversed) continue;

        const voucherNumber = await this.generateGLVoucherNumber(tx, original.voucherType);
        const reversingEntry = await tx.journalEntry.create({
          data: {
            voucherNumber,
            voucherType: original.voucherType,
            date: new Date(),
            memo: `Void of ${original.voucherNumber} (receipt ${receipt.receiptNo})`,
            narration: `Reversal for voided receipt ${receipt.receiptNo}`,
            sourceType: "collection_void",
            sourceId: admission.id,
            isPosted: true,
            createdById: userId,
            fiscalYearId,
            lines: {
              create: original.lines.map((line: any) => ({
                accountId: line.accountId,
                debit: line.credit,
                credit: line.debit,
                description: `Void: ${line.description || ""}`,
                partyType: line.partyType,
                partyId: line.partyId,
                partyLabel: line.partyLabel,
              })),
            },
          },
        });

        await tx.journalEntry.update({
          where: { id: original.id },
          data: { isReversed: true, reversedById: reversingEntry.id },
        });
      }

      await tx.accountingReceipt.update({
        where: { id: receipt.id },
        data: {
          isVoided: true,
          voidedAt: new Date(),
          voidedById: userId,
          voidReason: reason || null,
        },
      });

      return {
        admission: {
          id: updatedAdmission.id,
          admissionNo: updatedAdmission.admissionNo,
          currentBalance: updatedAdmission.currentBalance,
        },
        receiptNo: receipt.receiptNo,
      };
    });
  }

  /**
   * Draws existing advance credit into a freshly-created period bucket. Walks
   * the student's payment entries oldest-first, and for each one with cash not
   * yet allocated, creates an allocation row to `period` until `maxAmount`
   * (the bucket's outstanding due) is covered or the advance runs out.
   *
   * Pure sub-ledger bookkeeping — allocations don't change the gross
   * `currentBalance` (payments are already counted there); they just attribute
   * already-received cash to the new charge so the month shows as paid.
   *
   * Must run inside a Prisma transaction (`tx`). Returns the amount consumed.
   */
  async autoConsumeAdvance(
    tx: any,
    params: {
      admissionId: string;
      studentUserId: string;
      period: string;
      maxAmount: number;
      actorId: string;
    },
  ): Promise<number> {
    if (roundCurrency(params.maxAmount) <= 0) return 0;

    const [entries, allocs] = await Promise.all([
      tx.accountingLedgerEntry.findMany({
        where: { admissionId: params.admissionId },
        orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
      }),
      tx.accountingPaymentAllocation.findMany({
        where: { admissionId: params.admissionId },
      }),
    ]);
    // Refunded cash is gone: never draw more than the advance actually held.
    const { advanceCredit } = deriveLedgerBalance({ entries, allocations: allocs });
    const maxAmount = roundCurrency(Math.min(params.maxAmount, advanceCredit));
    if (maxAmount <= 0) return 0;

    const payments = entries.filter(
      (p: any) => p.entryType === "payment" && !isVoidRelatedEntry(p),
    );
    if (payments.length === 0) return 0;
    const allocatedByPayment = new Map<string, number>();
    for (const a of allocs) {
      allocatedByPayment.set(
        a.paymentEntryId,
        roundCurrency((allocatedByPayment.get(a.paymentEntryId) || 0) + a.amount),
      );
    }

    let remaining = maxAmount;
    let consumed = 0;
    for (const payment of payments) {
      if (remaining <= 0) break;
      const used = allocatedByPayment.get(payment.id) || 0;
      const free = roundCurrency(Math.abs(payment.amount) - used);
      if (free <= 0) continue;
      const take = roundCurrency(Math.min(free, remaining));
      if (take <= 0) continue;
      await tx.accountingPaymentAllocation.create({
        data: {
          admissionId: params.admissionId,
          studentUserId: params.studentUserId,
          paymentEntryId: payment.id,
          period: params.period,
          amount: take,
          createdBy: params.actorId,
        },
      });
      remaining = roundCurrency(remaining - take);
      consumed = roundCurrency(consumed + take);
    }
    return consumed;
  }

  // ---------------------------------------------------------------------------
  // Monthly billing GL hook
  // ---------------------------------------------------------------------------

  /**
   * Public hook used by the monthly billing cron to post the DR-Receivable /
   * CR-Income journal entry for one student's recurring fees. Thin delegate
   * over `createAdmissionGLEntries` so the cron service doesn't have to reach
   * into private methods or duplicate GL wiring. Must be invoked inside a
   * Prisma transaction (`tx`) so the ledger + GL writes are atomic.
   *
   * `sourceType` is fixed to "monthly_billing" so reports can distinguish
   * recurring billing from admission-time charges and ad-hoc bulk runs.
   */
  async postMonthlyBillingGL(
    tx: any,
    params: {
      admissionId: string;
      admissionNo: string;
      studentId: string;
      studentName: string;
      charges: Array<{ headKey: string; label: string; amount: number }>;
      totalCharges: number;
      totalDiscounts?: number;
      entryDate: Date;
      actorId: string;
      billingMonth: string;
      periodLabel: string;
    },
  ): Promise<void> {
    await this.createAdmissionGLEntries(tx, {
      admissionId: params.admissionId,
      admissionNo: params.admissionNo,
      studentId: params.studentId,
      studentName: params.studentName,
      charges: params.charges,
      totalCharges: params.totalCharges,
      totalDiscounts: params.totalDiscounts ?? 0,
      paymentAmount: 0,
      paymentMethod: "cash",
      entryDate: params.entryDate,
      actorId: params.actorId,
      sourceType: "monthly_billing",
      eventLabel: `Fee ${params.periodLabel}`,
      referenceOverride: `FEE-${params.billingMonth}-${params.admissionNo}`,
    });
  }

  /**
   * Posts the GL side of a scholarship discount that was written to the
   * student ledger. Positive `amount` = discount granted (DR 4500 / CR 1131);
   * negative = reversal of a previously granted discount.
   */
  async postScholarshipGL(
    tx: any,
    params: {
      admissionId: string;
      admissionNo: string;
      studentId: string;
      studentName: string;
      amount: number;
      entryDate: Date;
      actorId: string;
      memo: string;
      /** Journal source; credit notes post the same DR 4500 / CR 1131 pair. */
      sourceType?: string;
    },
  ): Promise<string | null> {
    const amount = roundCurrency(Math.abs(params.amount));
    if (amount <= 0) return null;
    const isReversal = params.amount < 0;

    const arAccount = await this.resolveGLAccountByCode(tx, GL_CODE_STUDENT_RECEIVABLE);
    const discountAccount = await this.resolveGLAccountByCode(tx, GL_CODE_DISCOUNT_CONTRA);
    if (!arAccount || !discountAccount) {
      // No chart of accounts yet: GL is skipped, as for every other posting.
      // A seeded chart missing these accounts would let the student ledger
      // and the GL drift apart, so refuse instead.
      if ((await tx.account.count()) === 0) return null;
      throw createServiceError(
        `GL account ${!arAccount ? GL_CODE_STUDENT_RECEIVABLE : GL_CODE_DISCOUNT_CONTRA} is missing or inactive; restore it before reducing student fees.`,
        422,
      );
    }

    const fiscalYearId = await resolveCurrentFiscalYearId(tx);
    const voucherNumber = await this.generateGLVoucherNumber(tx, "JV");
    const party = {
      partyType: "STUDENT",
      partyId: params.studentId,
      partyLabel: params.studentName,
    };

    const entry = await tx.journalEntry.create({
      data: {
        voucherNumber,
        voucherType: "JV",
        date: params.entryDate,
        memo: params.memo,
        narration: `${params.memo} — ${params.admissionNo}`,
        reference: params.admissionNo,
        sourceType: params.sourceType ?? "scholarship",
        sourceId: params.admissionId,
        isPosted: true,
        createdById: params.actorId,
        fiscalYearId,
        lines: {
          create: [
            {
              accountId: discountAccount.id,
              debit: isReversal ? 0 : amount,
              credit: isReversal ? amount : 0,
              description: params.memo,
            },
            {
              accountId: arAccount.id,
              debit: isReversal ? amount : 0,
              credit: isReversal ? 0 : amount,
              description: params.memo,
              ...party,
            },
          ],
        },
      },
    });
    return entry.id;
  }

  // ---------------------------------------------------------------------------
  // Bulk fee charges
  // ---------------------------------------------------------------------------

  /**
   * Builds the Prisma `where` clause that selects active admissions matching
   * a bulk-charge scope. At least one filter must be set; the controller
   * enforces that via the DTO.
   */
  private async buildBulkChargeWhere(scope: BulkChargeScope) {
    const where: GenericMap = { status: "active" };
    if (scope.classId) {
      // If the selected class is a parent class, include admissions stored under
      // its sections too — this handles the case where the admission wizard
      // showed sections as flat "class" items and the user picked a section.
      const childSections = (await classRepo.findMany({
        where: { parentClass: scope.classId },
        select: { id: true },
      })) as { id: string }[];
      where.classId =
        childSections.length > 0
          ? { in: [scope.classId, ...childSections.map((s) => s.id)] }
          : scope.classId;
    }
    if (scope.sectionId) where.sectionId = scope.sectionId;
    if (scope.batchId) where.batchId = scope.batchId;
    if (scope.academicYear) where.academicYear = scope.academicYear;
    if (scope.studentIds && scope.studentIds.length > 0) {
      where.studentUserId = { in: scope.studentIds };
    }
    return where;
  }

  /**
   * Returns the list of students that would be billed by a bulk-charge scope.
   * Used by the UI to preview impact before posting. No DB writes.
   */
  async previewBulkCharge(scope: BulkChargeScope) {
    const admissions = await accountingAdmissionRepo.findMany({
      where: await this.buildBulkChargeWhere(scope),
      orderBy: [{ classId: "asc" }, { admissionNo: "asc" }],
    });

    if (admissions.length === 0) {
      return { admissions: [], total: 0 };
    }

    const studentIds = [
      ...new Set(admissions.map((a: any) => a.studentUserId)),
    ];
    const students = await userRepo.findMany({
      where: { id: { in: studentIds } },
      select: { id: true, fullname: true, username: true, phone: true },
    });
    const studentMap = new Map<string, any>(
      students.map((s: any) => [s.id, s] as [string, any]),
    );

    const { classMap, batchMap } = await this.getClassAndBatchMaps(
      admissions.flatMap((a: any) => [a.classId, a.sectionId].filter(Boolean)),
      admissions.map((a: any) => a.batchId).filter(Boolean),
    );

    const rows = admissions.map((admission: any) => {
      const student = studentMap.get(admission.studentUserId);
      const classDoc = classMap.get(admission.classId);
      const sectionDoc = admission.sectionId
        ? classMap.get(admission.sectionId)
        : null;
      const batchDoc = admission.batchId
        ? batchMap.get(admission.batchId)
        : null;
      return {
        admissionId: admission.id,
        admissionNo: admission.admissionNo,
        academicYear: admission.academicYear,
        classId: admission.classId,
        className: classDoc?.name || null,
        sectionId: admission.sectionId || null,
        sectionName: sectionDoc?.name || null,
        batchId: admission.batchId || null,
        batchName: batchDoc?.name || null,
        currentBalance: admission.currentBalance,
        student: student
          ? {
              id: student.id,
              fullname: student.fullname,
              username: student.username,
              phone: student.phone,
            }
          : null,
      };
    });

    return { admissions: rows, total: rows.length };
  }

  /**
   * Posts a bulk fee charge to every active admission matching the scope.
   * For each admission we (a) write per-line AccountingLedgerEntry rows,
   * (b) bump totalCharges + currentBalance, and (c) emit one balanced GL JV
   * (DR Student Receivable / CR fee income accounts) tagged with a shared
   * batchReference so the entire batch can be reconciled or reversed later.
   */
  async createBulkCharge(data: CreateBulkChargeInput, userId: string) {
    const { result, studentUserIds, admissionIds } = await this.postBulkCharge(data, userId);
    // Separate transactions: a year credit locks the student before the
    // admission, the opposite order to the charge above.
    let yearCreditApplied = 0;
    try {
      yearCreditApplied = await scholarshipService.applyPendingYearCredits(studentUserIds, userId);
    } catch (error) {
      console.error("[bulk-charge] applying year credits failed:", error);
    }
    // After year credits, so advance only pays what is still owed.
    try {
      await this.spendAdvanceCredit(admissionIds, userId);
    } catch (error) {
      console.error("[bulk-charge] applying advance credit failed:", error);
    }
    return { ...result, yearCreditApplied };
  }

  /**
   * Each admission's unused advance credit pays its unpaid bills, oldest
   * first, as a payment would. Existing allocations are left as they are.
   */
  private async spendAdvanceCredit(admissionIds: string[], actorId: string) {
    for (const admissionId of new Set(admissionIds)) {
      await accountingPrisma.$transaction(async (tx: any) => {
        await tx.$queryRaw`SELECT id FROM "AccountingAdmission" WHERE id = ${admissionId} FOR UPDATE`;
        const [admission, entries, allocations] = await Promise.all([
          tx.accountingAdmission.findUnique({ where: { id: admissionId } }),
          tx.accountingLedgerEntry.findMany({ where: { admissionId } }),
          tx.accountingPaymentAllocation.findMany({ where: { admissionId } }),
        ]);
        const balance = deriveLedgerBalance({ entries, allocations });
        if (balance.advanceCredit <= 0) return;
        for (const bucket of balance.buckets) {
          if (bucket.due <= 0) continue;
          const used = await this.autoConsumeAdvance(tx, {
            admissionId,
            studentUserId: admission.studentUserId,
            period: bucket.period,
            maxAmount: bucket.due,
            actorId,
          });
          if (used < bucket.due) break;
        }
      });
    }
  }

  private async postBulkCharge(data: CreateBulkChargeInput, userId: string) {
    await feeHeadService.assertKeys(data.charges.map((l) => l.headKey));
    const bulkWhere = await this.buildBulkChargeWhere(data.scope);
    return accountingPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      const admissions = await tx.accountingAdmission.findMany({
        where: bulkWhere,
        orderBy: [{ admissionNo: "asc" }],
      });

      if (admissions.length === 0) {
        throw createServiceError(
          "No active admissions matched the selected scope",
          400,
        );
      }

      const charges = data.charges.map((line) => ({
        headKey: line.headKey,
        label: line.label,
        amount: roundCurrency(line.amount),
      }));
      const scholarshipLines = data.charges
        .map((line) => ({
          headKey: line.headKey,
          label: line.label,
          amount: bulkLineDiscountOf(line),
        }))
        .filter((line) => line.amount > 0);
      const scholarshipPerStudent = roundCurrency(
        scholarshipLines.reduce((sum, line) => sum + line.amount, 0),
      );
      const awardees = new Set(data.scholarship?.studentIds ?? []);
      const scopedStudents = new Set(admissions.map((a: any) => a.studentUserId));
      if ([...awardees].some((id) => !scopedStudents.has(id))) {
        throw createServiceError(
          "Scholarship students must be among the students being charged",
          422,
        );
      }
      const totalPerStudent = roundCurrency(
        charges.reduce((sum, line) => sum + line.amount, 0),
      );
      if (totalPerStudent <= 0) {
        throw createServiceError(
          "Total charge amount must be greater than zero",
          400,
        );
      }

      const chargeDate = toDate(data.chargeDate);

      // A shared reference threads through every JV in this batch so a single
      // batch can be filtered or reversed later.
      const bsYear = new Date().getFullYear() + 57;
      const bulkRefPrefix = `BULK-${bsYear}`;
      const lastBulk = await tx.journalEntry.findFirst({
        where: { reference: { startsWith: bulkRefPrefix } },
        orderBy: { reference: "desc" },
      });
      let bulkSeq = 1;
      if (lastBulk?.reference) {
        const parts = (lastBulk.reference as string).split("-");
        const num = parseInt(parts[parts.length - 1] || "0", 10);
        if (!isNaN(num)) bulkSeq = num + 1;
      }
      const batchReference = `${bulkRefPrefix}-${String(bulkSeq).padStart(4, "0")}`;

      const studentIds = [
        ...new Set(admissions.map((a: any) => a.studentUserId)),
      ];
      const studentList = await tx.user.findMany({
        where: { id: { in: studentIds } },
        select: { id: true, fullname: true },
      });
      const studentNameMap = new Map<string, string>(
        studentList.map((s: any) => [s.id, s.fullname] as [string, string]),
      );

      const description =
        data.notes?.trim() || charges.map((c) => c.label).join(", ");

      let admissionsCharged = 0;
      let totalAmount = 0;
      let scholarshipStudents = 0;
      let totalScholarship = 0;

      for (const admission of admissions) {
        let runningBalance = admission.currentBalance;
        const discounts = awardees.has(admission.studentUserId) ? scholarshipLines : [];
        const totalDiscount = awardees.has(admission.studentUserId) ? scholarshipPerStudent : 0;

        for (const line of charges) {
          runningBalance = roundCurrency(runningBalance + line.amount);
          await tx.accountingLedgerEntry.create({
            data: {
              admissionId: admission.id,
              studentUserId: admission.studentUserId,
              classId: admission.classId,
              sectionId: admission.sectionId || null,
              batchId: admission.batchId || null,
              academicYear: admission.academicYear,
              entryType: "charge",
              headKey: line.headKey,
              description: line.label,
              amount: line.amount,
              runningBalance,
              entryDate: chargeDate,
              metadata: {
                bulkChargeBatch: batchReference,
                notes: data.notes || null,
              },
              createdBy: userId,
              fiscalYearId,
            },
          });
        }

        // One-time scholarship: discounts posted to the same bucket as the
        // charge they reduce.
        for (const line of discounts) {
          runningBalance = roundCurrency(runningBalance - line.amount);
          await tx.accountingLedgerEntry.create({
            data: {
              admissionId: admission.id,
              studentUserId: admission.studentUserId,
              classId: admission.classId,
              sectionId: admission.sectionId || null,
              batchId: admission.batchId || null,
              academicYear: admission.academicYear,
              entryType: "discount",
              headKey: line.headKey,
              description: `Scholarship (one-time): ${line.label}`,
              amount: -line.amount,
              runningBalance,
              entryDate: chargeDate,
              metadata: {
                source: "bulk_charge_scholarship",
                bulkChargeBatch: batchReference,
                reason: data.scholarship?.reason || null,
              },
              createdBy: userId,
              fiscalYearId,
            },
          });
        }

        const updated = await tx.accountingAdmission.update({
          where: { id: admission.id },
          data: {
            totalCharges: roundCurrency(
              admission.totalCharges + totalPerStudent,
            ),
            totalDiscounts: roundCurrency(admission.totalDiscounts + totalDiscount),
            currentBalance: runningBalance,
            updatedBy: userId,
          },
        });

        await this.createAdmissionGLEntries(tx, {
          admissionId: updated.id,
          admissionNo: updated.admissionNo,
          studentId: admission.studentUserId,
          studentName: studentNameMap.get(admission.studentUserId) || "Student",
          charges,
          totalCharges: totalPerStudent,
          totalDiscounts: totalDiscount,
          paymentAmount: 0,
          paymentMethod: "cash",
          entryDate: chargeDate,
          actorId: userId,
          sourceType: "bulk_charge",
          eventLabel: description || "Bulk fee",
          referenceOverride: batchReference,
        });

        admissionsCharged += 1;
        totalAmount = roundCurrency(totalAmount + totalPerStudent);
        if (totalDiscount > 0) {
          scholarshipStudents += 1;
          totalScholarship = roundCurrency(totalScholarship + totalDiscount);
        }
      }

      return {
        result: {
          batchReference,
          admissionsCharged,
          totalAmount,
          scholarshipStudents,
          totalScholarship,
          chargedAt: chargeDate,
        },
        studentUserIds: admissions.map((a: any) => a.studentUserId as string),
        admissionIds: admissions.map((a: any) => a.id as string),
      };
    });
  }
  async getStudentProFormaInvoice(studentId: string, billingMonth: string) {
    const [yearStr, monthStr] = billingMonth.split("-");
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 1);

    const [student, activeAdmission, schoolProfile] = await Promise.all([
      userRepo.findUnique({
        where: { id: studentId },
        select: {
          id: true,
          fullname: true,
          phone: true,
          email: true,
          username: true,
        },
      }),
      accountingAdmissionRepo.findFirst({
        where: { studentUserId: studentId, status: "active" },
        orderBy: { createdAt: "desc" },
      }),
      this.getOrCreateSchoolProfile(),
    ]);

    if (!student) throw createServiceError("Student not found", 404);

    const studentProfile = await studentProfileRepo.findUnique({
      where: { userId: studentId },
      include: {
        guardians: {
          include: { guardian: true },
          take: 1,
          orderBy: { createdAt: "asc" },
        },
      },
    });

    let className = "";
    let sectionName = "";
    let previousArrears = 0;
    let period = billingMonth;
    let periodLabel = cycleLabel(MONTHLY_CONFIG, billingMonth);
    let currentCharges: Array<{
      headKey: string;
      label: string;
      amount: number;
    }> = [];
    let currentDiscounts: Array<{
      headKey: string;
      label: string;
      amount: number;
    }> = [];
    let currentPayments: Array<{
      headKey: string;
      label: string;
      amount: number;
    }> = [];

    if (activeAdmission) {
      const { classMap } = await this.getClassAndBatchMaps(
        [activeAdmission.classId, activeAdmission.sectionId].filter(Boolean),
        [],
      );
      className = classMap.get(activeAdmission.classId)?.name ?? "";
      sectionName = activeAdmission.sectionId
        ? (classMap.get(activeAdmission.sectionId)?.name ?? "")
        : "";

      // Pull the whole ledger + allocations and derive the authoritative
      // buckets — the invoice math now matches every other screen exactly.
      const [allEntries, allAllocations] = await Promise.all([
        accountingLedgerEntryRepo.findMany({
          where: { admissionId: activeAdmission.id },
          orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
        }),
        accountingPaymentAllocationRepo.findMany({
          where: { admissionId: activeAdmission.id },
        }),
      ]);

      const config = await resolveCycleConfig(accountingPrisma, activeAdmission);
      const bill = invoicePeriodOf(config, billingMonth, activeAdmission);
      period = bill.period;
      periodLabel = cycleLabel(config, billingMonth);

      const balanceView = buildAccountBalance(allEntries, allAllocations);
      const monthBucket = balanceView.buckets.find((b) => b.period === period);

      // Arrears carried forward = dues of every bucket strictly before this
      // cycle (the admission bucket plus any earlier cycles).
      previousArrears = roundCurrency(
        balanceView.buckets
          .filter((b) => b.period !== period && (b.isAdmission || b.period < period))
          .reduce((s, b) => s + b.due, 0),
      );

      if (monthBucket && monthBucket.charges > 0) {
        // Billed month — render the real postings, not a projection.
        currentCharges = allEntries
          .filter(
            (e: any) => e.entryType === "charge" && e.period === period,
          )
          .map((e: any) => ({
            headKey: e.headKey || "other",
            label: e.description || "Charge",
            amount: roundCurrency(e.amount),
          }));
        currentDiscounts = allEntries
          .filter(
            (e: any) => e.entryType === "discount" && e.period === period,
          )
          .map((e: any) => ({
            headKey: e.headKey || "other",
            label: e.description || "Discount",
            amount: roundCurrency(Math.abs(e.amount)),
          }));
        if (monthBucket.paid > 0) {
          currentPayments.push({
            headKey: "other",
            label: "Payments received",
            amount: roundCurrency(monthBucket.paid),
          });
        }
      } else {
        // Not yet billed — project this month's charges from the fee rule so
        // operators can preview/collect ahead. Clearly an estimate.
        const feeRule = await this.resolveFeeRule({
          classId: activeAdmission.classId,
          sectionId: activeAdmission.sectionId || undefined,
          batchId: activeAdmission.batchId || undefined,
          academicYear: activeAdmission.academicYear,
        });

        if (feeRule) {
          currentCharges = chargeLinesForPeriod(feeRule.heads, config, bill);

          if (studentProfile?.id) {
            const awards = await getBillableAwards(accountingPrisma, studentProfile.id);
            currentDiscounts.push(
              ...projectDiscountLines(awards as any[], currentCharges, bill),
            );
          }
        }

        // Advance credit already applied to this (future) month, if any.
        if (monthBucket && monthBucket.paid > 0) {
          currentPayments.push({
            headKey: "other",
            label: "Advance applied",
            amount: roundCurrency(monthBucket.paid),
          });
        }
      }
    }

    const guardian = studentProfile?.guardians?.[0]?.guardian ?? null;

    const totalCharges = currentCharges.reduce((s, l) => s + l.amount, 0);
    const totalDeductions =
      currentDiscounts.reduce((s, l) => s + l.amount, 0) +
      currentPayments.reduce((s, l) => s + l.amount, 0);
    const totalPayable = roundCurrency(
      previousArrears + totalCharges - totalDeductions,
    );

    return {
      school: {
        schoolName: schoolProfile.schoolName,
        schoolNamePrefix: schoolProfile.schoolNamePrefix || "",
        address: schoolProfile.address || "",
        phone: schoolProfile.phone || "",
        email: schoolProfile.email || "",
        pan: schoolProfile.pan || "",
        registrationNo: schoolProfile.registrationNo || "",
        logoUrl: schoolProfile.logoUrl || "",
      },
      student: {
        id: student.id,
        fullname: student.fullname,
        username: student.username,
        phone: student.phone || "",
        admissionNo: activeAdmission?.admissionNo ?? "",
        className,
        sectionName,
        rollNumber: studentProfile?.rollNumber ?? "",
        guardianName: guardian?.fullName ?? "",
        guardianPhone: guardian?.phone ?? "",
      },
      billingMonth: period,
      periodLabel,
      previousArrears,
      currentCharges,
      currentDiscounts,
      currentPayments,
      totalCharges: roundCurrency(totalCharges),
      totalDeductions: roundCurrency(totalDeductions),
      totalPayable,
    };
  }

  async getClassProFormaInvoices(
    classId: string,
    sectionId: string | undefined,
    billingMonth: string,
  ) {
    const [yearStr, monthStr] = billingMonth.split("-");
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 1);

    const whereClause: any = { classId, status: "active" };
    if (sectionId) whereClause.sectionId = sectionId;

    const admissions = await accountingAdmissionRepo.findMany({
      where: whereClause,
      orderBy: { admissionNo: "asc" },
    });

    if (admissions.length === 0) return { invoices: [], total: 0 };

    const studentUserIds = admissions.map((a: any) => a.studentUserId);
    const admissionIds = admissions.map((a: any) => a.id);

    const allClassIds = [
      ...new Set([
        ...admissions.map((a: any) => a.classId),
        ...admissions.map((a: any) => a.sectionId).filter(Boolean),
      ]),
    ];

    const [
      students,
      studentProfiles,
      allEntries,
      allAllocations,
      schoolProfile,
    ] = await Promise.all([
      userRepo.findMany({
        where: { id: { in: studentUserIds } },
        select: { id: true, fullname: true, phone: true, username: true },
      }),
      studentProfileRepo.findMany({
        where: { userId: { in: studentUserIds } },
        include: {
          guardians: {
            include: { guardian: true },
            take: 1,
            orderBy: { createdAt: "asc" },
          },
        },
      }),
      accountingLedgerEntryRepo.findMany({
        where: { admissionId: { in: admissionIds } },
        orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
      }),
      accountingPaymentAllocationRepo.findMany({
        where: { admissionId: { in: admissionIds } },
      }),
      this.getOrCreateSchoolProfile(),
    ]);

    const { classMap } = await this.getClassAndBatchMaps(
      allClassIds as string[],
      [],
    );

    const studentMap = new Map((students as any[]).map((s: any) => [s.id, s]));
    const profileMap = new Map(
      (studentProfiles as any[]).map((p: any) => [p.userId, p]),
    );

    // Group ledger entries + allocations by admission so each invoice derives
    // from the same bucket math as every other screen.
    const entriesByAdmission = new Map<string, any[]>();
    for (const entry of allEntries as any[]) {
      if (!entriesByAdmission.has(entry.admissionId))
        entriesByAdmission.set(entry.admissionId, []);
      entriesByAdmission.get(entry.admissionId)!.push(entry);
    }
    const allocationsByAdmission = new Map<string, any[]>();
    for (const alloc of allAllocations as any[]) {
      if (!allocationsByAdmission.has(alloc.admissionId))
        allocationsByAdmission.set(alloc.admissionId, []);
      allocationsByAdmission.get(alloc.admissionId)!.push(alloc);
    }

    // Resolve fee rules once per unique (classId|sectionId|batchId|academicYear) combination.
    const feeRuleCache = new Map<string, any>();
    const feeRuleKey = (a: any) =>
      `${a.classId}|${a.sectionId ?? ""}|${a.batchId ?? ""}|${a.academicYear ?? ""}`;
    const uniqueKeys: string[] = [
      ...new Set<string>((admissions as any[]).map(feeRuleKey)),
    ];
    await Promise.all(
      uniqueKeys.map(async (key) => {
        const [rClassId, rSectionId, rBatchId, rAcademicYear] = key.split("|");
        const rule = await this.resolveFeeRule({
          classId: rClassId,
          sectionId: rSectionId || undefined,
          batchId: rBatchId || undefined,
          academicYear: rAcademicYear || undefined,
        });
        feeRuleCache.set(key, rule);
      }),
    );

    // Batch-fetch billable scholarships for all profiles.
    const profileIds = (studentProfiles as any[])
      .map((p: any) => p.id)
      .filter(Boolean);
    const allScholarships = profileIds.length
      ? await studentScholarshipRepo.findMany({
          where: { studentId: { in: profileIds }, ...BILLABLE_AWARD_FILTER },
          include: { scheme: true },
          orderBy: { createdAt: "asc" },
        })
      : [];
    const scholarshipsByProfileId = new Map<string, any[]>();
    for (const award of allScholarships as any[]) {
      if (!scholarshipsByProfileId.has(award.studentId))
        scholarshipsByProfileId.set(award.studentId, []);
      scholarshipsByProfileId.get(award.studentId)!.push(award);
    }

    const resolveCycle = createCycleResolver(accountingPrisma);
    const configs = await Promise.all((admissions as any[]).map((a) => resolveCycle(a)));

    const schoolData = {
      schoolName: schoolProfile.schoolName,
      schoolNamePrefix: schoolProfile.schoolNamePrefix || "",
      address: schoolProfile.address || "",
      phone: schoolProfile.phone || "",
      email: schoolProfile.email || "",
      pan: schoolProfile.pan || "",
      registrationNo: schoolProfile.registrationNo || "",
      logoUrl: schoolProfile.logoUrl || "",
    };

    const invoices = admissions.map((admission: any, index: number) => {
      const config = configs[index];
      const bill = invoicePeriodOf(config, billingMonth, admission);
      const period = bill.period;
      const student = studentMap.get(admission.studentUserId);
      const profile = profileMap.get(admission.studentUserId);
      const guardian = profile?.guardians?.[0]?.guardian ?? null;

      const admissionEntries = entriesByAdmission.get(admission.id) ?? [];
      const admissionAllocations =
        allocationsByAdmission.get(admission.id) ?? [];
      const balanceView = buildAccountBalance(
        admissionEntries,
        admissionAllocations,
      );
      const monthBucket = balanceView.buckets.find((b) => b.period === period);

      // Arrears = dues of every bucket strictly before this cycle.
      const previousArrears = roundCurrency(
        balanceView.buckets
          .filter((b) => b.period !== period && (b.isAdmission || b.period < period))
          .reduce((s, b) => s + b.due, 0),
      );

      const currentCharges: Array<{
        headKey: string;
        label: string;
        amount: number;
      }> = [];
      const currentDiscounts: Array<{
        headKey: string;
        label: string;
        amount: number;
      }> = [];
      const currentPayments: Array<{
        headKey: string;
        label: string;
        amount: number;
      }> = [];

      if (monthBucket && monthBucket.charges > 0) {
        // Billed month — real postings.
        for (const e of admissionEntries) {
          if (e.period !== period) continue;
          if (e.entryType === "charge") {
            currentCharges.push({
              headKey: e.headKey || "other",
              label: e.description || "Charge",
              amount: roundCurrency(e.amount),
            });
          } else if (e.entryType === "discount") {
            currentDiscounts.push({
              headKey: e.headKey || "other",
              label: e.description || "Discount",
              amount: roundCurrency(Math.abs(e.amount)),
            });
          }
        }
        if (monthBucket.paid > 0) {
          currentPayments.push({
            headKey: "other",
            label: "Payments received",
            amount: roundCurrency(monthBucket.paid),
          });
        }
      } else {
        // Not yet billed — project charges from fee rule (estimate).
        const feeRule = feeRuleCache.get(feeRuleKey(admission));
        const projected = feeRule
          ? chargeLinesForPeriod(feeRule.heads, config, bill)
          : [];
        currentCharges.push(...projected);

        const profileId = profile?.id;
        if (profileId) {
          currentDiscounts.push(
            ...projectDiscountLines(
              scholarshipsByProfileId.get(profileId) ?? [],
              currentCharges,
              bill,
            ),
          );
        }

        if (monthBucket && monthBucket.paid > 0) {
          currentPayments.push({
            headKey: "other",
            label: "Advance applied",
            amount: roundCurrency(monthBucket.paid),
          });
        }
      }

      const totalCharges = currentCharges.reduce((s, l) => s + l.amount, 0);
      const totalDeductions =
        currentDiscounts.reduce((s, l) => s + l.amount, 0) +
        currentPayments.reduce((s, l) => s + l.amount, 0);
      const totalPayable = roundCurrency(
        previousArrears + totalCharges - totalDeductions,
      );

      return {
        school: schoolData,
        student: {
          id: student?.id ?? admission.studentUserId,
          fullname: student?.fullname ?? "Unknown",
          username: student?.username ?? "",
          phone: student?.phone ?? "",
          admissionNo: admission.admissionNo,
          className: classMap.get(admission.classId)?.name ?? "",
          sectionName: admission.sectionId
            ? (classMap.get(admission.sectionId)?.name ?? "")
            : "",
          rollNumber: profile?.rollNumber ?? "",
          guardianName: guardian?.fullName ?? "",
          guardianPhone: guardian?.phone ?? "",
        },
        billingMonth: period,
        periodLabel: cycleLabel(config, billingMonth),
        previousArrears,
        currentCharges,
        currentDiscounts,
        currentPayments,
        totalCharges: roundCurrency(totalCharges),
        totalDeductions: roundCurrency(totalDeductions),
        totalPayable,
      };
    });

    return { invoices, total: invoices.length };
  }

  /**
   * Annual statement for one student: the full set of period buckets (the
   * one-time admission bucket + every billed month) for the active admission's
   * academic year, plus year totals. Drives the "Annual Statement" print and
   * answers "paid sum per annum" (totalPaid) alongside per-month detail.
   */
  async getAnnualStatement(studentId: string) {
    const [student, activeAdmission, schoolProfile] = await Promise.all([
      userRepo.findUnique({
        where: { id: studentId },
        select: { id: true, fullname: true, username: true, phone: true },
      }),
      accountingAdmissionRepo.findFirst({
        where: { studentUserId: studentId, status: "active" },
        orderBy: { createdAt: "desc" },
      }),
      this.getOrCreateSchoolProfile(),
    ]);

    if (!student) throw createServiceError("Student not found", 404);

    const studentProfile = await studentProfileRepo.findUnique({
      where: { userId: studentId },
      include: {
        guardians: {
          include: { guardian: true },
          take: 1,
          orderBy: { createdAt: "asc" },
        },
      },
    });

    let className = "";
    let sectionName = "";
    let buckets: ReturnType<typeof buildAccountBalance>["buckets"] = [];
    let advanceCredit = 0;
    let currentBalance = 0;

    if (activeAdmission) {
      const { classMap } = await this.getClassAndBatchMaps(
        [activeAdmission.classId, activeAdmission.sectionId].filter(Boolean),
        [],
      );
      className = classMap.get(activeAdmission.classId)?.name ?? "";
      sectionName = activeAdmission.sectionId
        ? (classMap.get(activeAdmission.sectionId)?.name ?? "")
        : "";

      const [entries, allocations] = await Promise.all([
        accountingLedgerEntryRepo.findMany({
          where: { admissionId: activeAdmission.id },
          orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
        }),
        accountingPaymentAllocationRepo.findMany({
          where: { admissionId: activeAdmission.id },
        }),
      ]);

      const balanceView = buildAccountBalance(entries, allocations);
      buckets = balanceView.buckets;
      advanceCredit = balanceView.advanceCredit;
      currentBalance = balanceView.currentBalance;
    }

    const guardian = studentProfile?.guardians?.[0]?.guardian ?? null;

    const summary = buckets.reduce(
      (acc, b) => ({
        totalCharges: roundCurrency(acc.totalCharges + b.charges),
        totalDiscounts: roundCurrency(acc.totalDiscounts + b.discounts),
        totalPaid: roundCurrency(acc.totalPaid + b.paid),
        totalDue: roundCurrency(acc.totalDue + b.due),
      }),
      { totalCharges: 0, totalDiscounts: 0, totalPaid: 0, totalDue: 0 },
    );

    return {
      school: {
        schoolName: schoolProfile.schoolName,
        schoolNamePrefix: schoolProfile.schoolNamePrefix || "",
        address: schoolProfile.address || "",
        phone: schoolProfile.phone || "",
        email: schoolProfile.email || "",
        pan: schoolProfile.pan || "",
        registrationNo: schoolProfile.registrationNo || "",
        logoUrl: schoolProfile.logoUrl || "",
      },
      student: {
        id: student.id,
        fullname: student.fullname,
        username: student.username,
        phone: student.phone || "",
        admissionNo: activeAdmission?.admissionNo ?? "",
        className,
        sectionName,
        rollNumber: studentProfile?.rollNumber ?? "",
        guardianName: guardian?.fullName ?? "",
        guardianPhone: guardian?.phone ?? "",
      },
      academicYear: activeAdmission?.academicYear ?? "",
      buckets,
      advanceCredit,
      currentBalance,
      summary: {
        ...summary,
        advanceCredit,
        currentBalance,
      },
    };
  }

  private async checkAcademicIncomplete(classSectionId: string): Promise<boolean> {
    const incompleteExam = await accountingPrisma.exam.findFirst({
      where: {
        classSectionIds: { has: classSectionId },
        isCompleted: true,
        OR: [{ resultsPublishedAt: null }, { resultsLockedAt: null }],
      },
      select: { id: true },
    });
    return !!incompleteExam;
  }

  private async checkLibraryOutstanding(studentId: string): Promise<boolean> {
    const count = await accountingPrisma.libraryTransaction.count({
      where: { userId: studentId, status: { in: ["issued", "overdue"] } },
    });
    return count > 0;
  }

  async previewPromoteStudents(data: PromoteStudentsInput) {
    const { promotions, classId, sectionId, batchId, academicYear, isGraduation } = data;

    if (!isGraduation) {
      await this.ensureClassAndSection(classId!, sectionId);
      await this.ensureBatch(batchId!);
    }

    const targetFeeRule = isGraduation
      ? null
      : await this.findBestFeeRule(classId!, { sectionId, batchId, academicYear });
    const noFeeRule = !isGraduation && !targetFeeRule;

    const readiness = await Promise.all(
      promotions.map(async ({ studentId, dueHandling }) => {
        const student = await accountingPrisma.user.findUnique({
          where: { id: studentId },
          select: { id: true, fullname: true },
        });
        if (!student) {
          return {
            studentId,
            fullname: null as string | null,
            outstandingBalance: 0,
            advanceBalance: 0,
            blockers: ["NOT_FOUND"] as string[],
            warnings: [] as string[],
          };
        }

        const admission = await accountingPrisma.accountingAdmission.findFirst({
          where: { studentUserId: studentId, status: "active" },
          orderBy: [{ admissionDate: "desc" }, { createdAt: "desc" }],
        });

        const balance = roundCurrency(admission?.currentBalance ?? 0);
        const blockers: string[] = [];
        const warnings: string[] = [];

        if (dueHandling === "block" && balance > 0) blockers.push("DUES");

        if (!isGraduation && admission) {
          const classSectionId = admission.sectionId ?? admission.classId;
          if (await this.checkAcademicIncomplete(classSectionId)) {
            blockers.push("ACADEMIC_INCOMPLETE");
          }
        }

        if (await this.checkLibraryOutstanding(studentId)) {
          blockers.push("LIBRARY_OUTSTANDING");
        }

        if (noFeeRule) warnings.push("NO_FEE_RULE");

        return {
          studentId,
          fullname: student.fullname,
          outstandingBalance: Math.max(0, balance),
          advanceBalance: Math.min(0, balance),
          blockers,
          warnings,
        };
      }),
    );

    return { readiness, noFeeRule };
  }

  async promoteStudents(data: PromoteStudentsInput, userId: string) {
    const { promotions, classId, sectionId, batchId, academicYear, reason, rollNumberStrategy, isGraduation } = data;
    const { academicYearId: explicitAcademicYearId, termId, rolloverRunId } = data;

    // The PromotionBatch row can only be written at the end, once the counts
    // are known, but every enrollment and ClassHistory row this run produces
    // has to point back at it. Minting the id up front is what lets a run be
    // reconstructed later; the columns and their indexes already existed and
    // were being left null on every row.
    const promotionBatchId = randomUUID();

    if (!isGraduation) {
      await this.ensureClassAndSection(classId!, sectionId);
      await this.ensureBatch(batchId!);
    }

    const targetFeeRule = isGraduation
      ? null
      : await this.findBestFeeRule(classId!, { sectionId, batchId, academicYear });

    const newClassDoc = isGraduation
      ? null
      : await accountingPrisma.class.findUnique({
          where: { id: classId! },
          select: { id: true, name: true },
        });
    const newSectionDoc =
      isGraduation || !sectionId
        ? null
        : await accountingPrisma.class.findUnique({ where: { id: sectionId }, select: { id: true, name: true } });

    // Resolved once for the whole batch call (not per student) — every
    // promotion in this request targets the same academic year.
    // An explicit id wins. A title that resolves to nothing is now a hard
    // error rather than a silent fall back to the school's default year —
    // that fallback could promote an entire cohort into the wrong year on a
    // renamed or mistyped title, with no signal that it had happened.
    const targetAcademicYearId = isGraduation
      ? null
      : (explicitAcademicYearId ?? (await academicYearRepository.findByTitle(academicYear!))?.id ?? null);

    if (!isGraduation && !targetAcademicYearId) {
      throw createServiceError(
        `Academic year "${academicYear}" could not be resolved. Select an existing academic year before promoting.`,
        422,
      );
    }

    const results: Array<{
      studentId: string;
      success: boolean;
      skipped?: boolean;
      error?: string;
      oldBalance?: number;
      advanceCarried?: number;
      newAdmissionId?: string;
      enrollmentSyncError?: string;
    }> = [];

    for (const { studentId, dueHandling, sectionId: rowSectionId, overrideBlockers } of promotions) {
      const effectiveSectionId = rowSectionId ?? sectionId;

      // The enrollment layer lives in its own transaction and cannot be
      // joined to the accounting one below, so ask it up front whether it
      // would accept this promotion. Without this, a refusal there would
      // surface only after the admission, GL and ClassHistory rows had
      // already committed — leaving the student promoted for accounting and
      // not for academics, with the caller told it succeeded.
      if (!isGraduation && targetAcademicYearId) {
        const conflict = await enrollmentService.checkPromotionConflict({
          studentUserId: studentId,
          academicYearId: targetAcademicYearId,
          classId: classId!,
          batchId: batchId!,
          termId,
        });
        if (conflict) {
          results.push({ studentId, success: false as const, error: conflict });
          continue;
        }
      }

      const studentResult = await (async () => {
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            return await accountingPrisma.$transaction(async (tx: any) => {
          const fiscalYearId = await resolveCurrentFiscalYearId(tx);
          const student = await tx.user.findUnique({
            where: { id: studentId },
            select: { id: true, fullname: true, username: true },
          });
          if (!student) throw createServiceError("Student not found", 404);

          if (!isGraduation) {
            const existingTargetAdmission = await tx.accountingAdmission.findFirst({
              where: { studentUserId: studentId, classId: classId!, academicYear: academicYear!, status: "active" },
              select: { id: true },
            });
            if (existingTargetAdmission) {
              return { studentId, success: true as const, skipped: true as const, newAdmissionId: existingTargetAdmission.id };
            }
          }

          const oldAdmission = await tx.accountingAdmission.findFirst({
            where: { studentUserId: studentId, status: "active" },
            orderBy: [{ admissionDate: "desc" }, { createdAt: "desc" }],
          });

          if (!isGraduation && oldAdmission?.classId === classId) {
            throw createServiceError(
              "Self-promotion: student is already enrolled in the target class. Choose a different target class.",
              422,
            );
          }

          if (!isGraduation && oldAdmission) {
            const classSectionId = oldAdmission.sectionId ?? oldAdmission.classId;
            if (!(overrideBlockers ?? []).includes("ACADEMIC_INCOMPLETE")) {
              if (await this.checkAcademicIncomplete(classSectionId)) {
                throw createServiceError(
                  "Exam results not yet published and locked for this class. Publish results first, or explicitly override this check.",
                  422,
                );
              }
            }
          }

          if (!(overrideBlockers ?? []).includes("LIBRARY_OUTSTANDING")) {
            if (await this.checkLibraryOutstanding(studentId)) {
              throw createServiceError(
                "Student has unreturned library books. Return books first, or explicitly override this check.",
                422,
              );
            }
          }

          const oldClassDoc = oldAdmission
            ? await tx.class.findUnique({ where: { id: oldAdmission.classId }, select: { id: true, name: true } })
            : null;

          const oldBalance = roundCurrency(oldAdmission?.currentBalance ?? 0);

          if (oldAdmission) {
            if (dueHandling === "block" && oldBalance > 0) {
              throw createServiceError(
                `Student has outstanding dues of ${oldBalance}. Clear dues before promoting.`,
                422,
              );
            }

            if (dueHandling === "waive" && oldBalance > 0) {
              await tx.accountingLedgerEntry.create({
                data: {
                  admissionId: oldAdmission.id,
                  studentUserId: studentId,
                  classId: oldAdmission.classId,
                  sectionId: oldAdmission.sectionId || null,
                  batchId: oldAdmission.batchId || null,
                  academicYear: oldAdmission.academicYear,
                  entryType: "discount",
                  headKey: "other",
                  description: "Fee waiver — class promotion",
                  amount: oldBalance,
                  runningBalance: 0,
                  period: ADMISSION_PERIOD,
                  entryDate: new Date(),
                  createdBy: userId,
                  fiscalYearId,
                },
              });

              await tx.accountingAdmission.update({
                where: { id: oldAdmission.id },
                data: {
                  totalDiscounts: roundCurrency(oldAdmission.totalDiscounts + oldBalance),
                  currentBalance: 0,
                  updatedBy: userId,
                },
              });

              // GL: DR Discount Contra / CR Student Receivable
              const arAccount = await this.resolveGLAccountByCode(tx, GL_CODE_STUDENT_RECEIVABLE);
              const discountAccount = await this.resolveGLAccountByCode(tx, GL_CODE_DISCOUNT_CONTRA);
              if (arAccount && discountAccount) {
                const voucherNo = await this.generateGLVoucherNumber(tx, "JV");
                await tx.journalEntry.create({
                  data: {
                    voucherNumber: voucherNo,
                    voucherType: "JV",
                    date: new Date(),
                    memo: `Promotion fee waiver — ${student.fullname}`,
                    narration: `Dues waived on promotion from ${oldClassDoc?.name ?? oldAdmission.classId}`,
                    reference: oldAdmission.admissionNo,
                    sourceType: "promotion",
                    sourceId: oldAdmission.id,
                    isPosted: true,
                    createdById: userId,
                    fiscalYearId,
                    lines: {
                      create: [
                        { accountId: discountAccount.id, debit: oldBalance, credit: 0, description: `Waiver — ${student.fullname}` },
                        {
                          accountId: arAccount.id,
                          debit: 0,
                          credit: oldBalance,
                          description: `AR reduction — ${student.fullname}`,
                          partyType: "STUDENT",
                          partyId: studentId,
                          partyLabel: student.fullname,
                        },
                      ],
                    },
                  },
                });
              }
            }

            await tx.accountingAdmission.update({
              where: { id: oldAdmission.id },
              data: { status: isGraduation ? "graduated" : "promoted", updatedBy: userId },
            });
          }

          // ── Graduation path ──────────────────────────────────────────────────
          if (isGraduation) {
            const oldClassName = oldClassDoc?.name ?? oldAdmission?.classId ?? "unknown class";
            const graduationProfile = await tx.studentProfile.upsert({
              where: { userId: studentId },
              update: { status: "graduated", classId: null, sectionId: null, batchId: null, academicYear: null, rollNumber: null, updatedBy: userId },
              create: { userId: studentId, status: "graduated", createdBy: userId, updatedBy: userId },
            });
            await scholarshipService.expireAllForStudent(tx, graduationProfile.id);
            await tx.studentTimelineEntry.create({
              data: {
                studentId: graduationProfile.id,
                title: "Graduated",
                description: reason ? `Student graduated from ${oldClassName}. ${reason}` : `Student graduated from ${oldClassName}.`,
                entryType: "graduation",
                category: "academic",
                priority: "high",
                occurredAt: new Date(),
                visibleToGuardian: true,
                isConfidential: false,
                metadata: { fromClassId: oldAdmission?.classId ?? null, fromClassName: oldClassName, oldAdmissionId: oldAdmission?.id ?? null, oldBalance, dueHandling },
                createdBy: userId,
              },
            });

            await tx.classHistory.create({
              data: {
                studentUserId: studentId,
                fromClassId: oldAdmission?.classId ?? null,
                toClassId: null,
                changedBy: userId,
                reason: "graduation",
              },
            });

            return { studentId, success: true as const, oldBalance };
          }

          // ── Standard promotion path ──────────────────────────────────────────
          const admissionNo = await this.generateAdmissionNo(tx);
          const newAdmission = await tx.accountingAdmission.create({
            data: {
              studentUserId: studentId,
              classId: classId!,
              sectionId: effectiveSectionId || null,
              batchId: batchId!,
              academicYear: academicYear!,
              admissionNo,
              admissionDate: new Date(),
              feeRuleId: targetFeeRule?.id || null,
              admissionFee: 0,
              totalCharges: 0,
              totalDiscounts: 0,
              totalPaid: 0,
              currentBalance: 0,
              documents: [],
              notes: reason || null,
              status: "active",
              createdBy: userId,
              updatedBy: userId,
            },
          });

          if (dueHandling === "carry_forward" && oldBalance > 0 && oldAdmission) {
            const oldClassName = oldClassDoc?.name ?? "previous class";
            await tx.accountingLedgerEntry.create({
              data: {
                admissionId: newAdmission.id,
                studentUserId: studentId,
                classId: classId!,
                sectionId: effectiveSectionId || null,
                batchId: batchId!,
                academicYear: academicYear!,
                entryType: "charge",
                headKey: "opening_arrears",
                description: `Arrears carried forward from ${oldClassName}`,
                amount: oldBalance,
                runningBalance: oldBalance,
                period: ADMISSION_PERIOD,
                entryDate: new Date(),
                createdBy: userId,
                fiscalYearId,
              },
            });

            await tx.accountingAdmission.update({
              where: { id: newAdmission.id },
              data: {
                totalCharges: oldBalance,
                currentBalance: oldBalance,
                updatedBy: userId,
              },
            });

            // GL: DR Student Receivable / CR Student Receivable (transfer — net zero across admission records)
            const arAccount = await this.resolveGLAccountByCode(tx, GL_CODE_STUDENT_RECEIVABLE);
            if (arAccount) {
              const voucherNo = await this.generateGLVoucherNumber(tx, "JV");
              await tx.journalEntry.create({
                data: {
                  voucherNumber: voucherNo,
                  voucherType: "JV",
                  date: new Date(),
                  memo: `Arrears carry-forward — ${student.fullname}`,
                  narration: `Balance of ${oldBalance} transferred from ${oldClassDoc?.name ?? "previous class"} to ${newClassDoc?.name ?? classId}`,
                  reference: admissionNo,
                  sourceType: "promotion",
                  sourceId: newAdmission.id,
                  isPosted: true,
                  createdById: userId,
                  fiscalYearId,
                  lines: {
                    create: [
                      {
                        accountId: arAccount.id,
                        debit: oldBalance,
                        credit: 0,
                        description: `AR carry-forward — ${newClassDoc?.name ?? classId}`,
                        partyType: "STUDENT",
                        partyId: studentId,
                        partyLabel: student.fullname,
                      },
                      {
                        accountId: arAccount.id,
                        debit: 0,
                        credit: oldBalance,
                        description: `AR transfer from — ${oldClassDoc?.name ?? "previous"}`,
                        partyType: "STUDENT",
                        partyId: studentId,
                        partyLabel: student.fullname,
                      },
                    ],
                  },
                },
              });
            }
          }

          // Always carry forward credit balances — never vaporize pre-paid money
          const advanceCarried = oldBalance < 0 && !!oldAdmission ? Math.abs(oldBalance) : 0;
          if (advanceCarried > 0) {
            const oldClassName = oldClassDoc?.name ?? "previous class";

            await tx.accountingLedgerEntry.create({
              data: {
                admissionId: newAdmission.id,
                studentUserId: studentId,
                classId: classId!,
                sectionId: effectiveSectionId || null,
                batchId: batchId!,
                academicYear: academicYear!,
                entryType: "payment",
                headKey: "opening_advance",
                description: `Advance carried forward from ${oldClassName}`,
                amount: advanceCarried,
                runningBalance: oldBalance,
                period: ADMISSION_PERIOD,
                entryDate: new Date(),
                createdBy: userId,
                fiscalYearId,
              },
            });

            await tx.accountingAdmission.update({
              where: { id: newAdmission.id },
              data: {
                totalPaid: advanceCarried,
                currentBalance: oldBalance,
                updatedBy: userId,
              },
            });

            const arAccount = await this.resolveGLAccountByCode(tx, GL_CODE_STUDENT_RECEIVABLE);
            if (arAccount) {
              const voucherNo = await this.generateGLVoucherNumber(tx, "JV");
              await tx.journalEntry.create({
                data: {
                  voucherNumber: voucherNo,
                  voucherType: "JV",
                  date: new Date(),
                  memo: `Advance carry-forward — ${student.fullname}`,
                  narration: `Credit of ${advanceCarried} transferred from ${oldClassDoc?.name ?? "previous class"} to ${newClassDoc?.name ?? classId}`,
                  reference: admissionNo,
                  sourceType: "promotion",
                  sourceId: newAdmission.id,
                  isPosted: true,
                  createdById: userId,
                  fiscalYearId,
                  lines: {
                    create: [
                      {
                        accountId: arAccount.id,
                        debit: advanceCarried,
                        credit: 0,
                        description: `Advance transfer from — ${oldClassDoc?.name ?? "previous"}`,
                        partyType: "STUDENT",
                        partyId: studentId,
                        partyLabel: student.fullname,
                      },
                      {
                        accountId: arAccount.id,
                        debit: 0,
                        credit: advanceCarried,
                        description: `Advance carry-forward — ${newClassDoc?.name ?? classId}`,
                        partyType: "STUDENT",
                        partyId: studentId,
                        partyLabel: student.fullname,
                      },
                    ],
                  },
                },
              });
            }
          }

          const effectiveSectionDoc = effectiveSectionId !== sectionId
            ? await tx.class.findUnique({ where: { id: effectiveSectionId! }, select: { id: true, name: true } })
            : newSectionDoc;

          const studentProfile = await tx.studentProfile.upsert({
            where: { userId: studentId },
            update: {
              classId: classId!,
              sectionId: effectiveSectionId || null,
              batchId: batchId!,
              academicYear: academicYear!,
              status: "ACTIVE",
              ...(rollNumberStrategy === "clear" ? { rollNumber: null } : {}),
              updatedBy: userId,
            },
            create: {
              userId: studentId,
              classId: classId!,
              sectionId: effectiveSectionId || null,
              batchId: batchId!,
              academicYear: academicYear!,
              status: "ACTIVE",
              createdBy: userId,
              updatedBy: userId,
            },
          });

          const newClassName = newClassDoc?.name ?? classId;
          const newSectionName = effectiveSectionDoc?.name;
          const oldClassName = oldClassDoc?.name ?? oldAdmission?.classId ?? "previous class";
          const fullTarget = newSectionName ? `${newClassName} — ${newSectionName}` : newClassName;

          await tx.studentTimelineEntry.create({
            data: {
              studentId: studentProfile.id,
              title: `Promoted to ${fullTarget}`,
              description: reason
                ? `Promoted from ${oldClassName} to ${fullTarget}. ${reason}`
                : `Promoted from ${oldClassName} to ${fullTarget}.`,
              entryType: "class_promotion",
              category: "academic",
              priority: "normal",
              occurredAt: new Date(),
              visibleToGuardian: true,
              isConfidential: false,
              metadata: {
                fromClassId: oldAdmission?.classId ?? null,
                fromClassName: oldClassName,
                fromSectionId: oldAdmission?.sectionId ?? null,
                toClassId: classId,
                toClassName: newClassName,
                toSectionId: effectiveSectionId ?? null,
                oldAdmissionId: oldAdmission?.id ?? null,
                newAdmissionId: newAdmission.id,
                oldBalance,
                dueHandling,
                advanceCarried: advanceCarried || undefined,
              },
              createdBy: userId,
            },
          });

          await tx.classHistory.create({
            data: {
              studentUserId: studentId,
              fromClassId: oldAdmission?.classId ?? null,
              toClassId: classId!,
              changedBy: userId,
              reason: oldAdmission ? "promotion" : "initial",
              promotionBatchId,
            },
          });

          return { studentId, success: true as const, oldBalance, advanceCarried: advanceCarried || undefined, newAdmissionId: newAdmission.id };
            });
          } catch (err: any) {
            // Retry up to 3 times on admissionNo unique-key collision (concurrent promotions).
            if (err?.code === "P2002" && attempt < 2) continue;
            return { studentId, success: false as const, error: err?.message ?? "Unexpected error" };
          }
        }
        return { studentId, success: false as const, error: "Admission number conflict — please retry" };
      })();

      const enrollmentSyncError = await this.syncPromotionEnrollment(studentId, studentResult, {
        isGraduation,
        classId,
        batchId,
        sectionId: effectiveSectionId,
        academicYearId: targetAcademicYearId,
        termId,
        rolloverRunId,
        promotionBatchId,
        actorId: userId,
      });

      results.push(enrollmentSyncError ? { ...studentResult, enrollmentSyncError } : studentResult);
    }

    const succeeded = results.filter((r) => r.success && !r.skipped).length;
    const enrollmentSyncFailed = results.filter((r) => r.enrollmentSyncError).length;
    const skipped = results.filter((r) => r.skipped).length;
    const failed = results.filter((r) => !r.success).length;

    await accountingPrisma.promotionBatch.create({
      data: {
        id: promotionBatchId,
        schoolId: getCurrentSchoolId(),
        sourceClassId: promotions[0]
          ? (await accountingPrisma.accountingAdmission
              .findFirst({ where: { studentUserId: promotions[0].studentId, status: "promoted" }, select: { classId: true } })
              .then((a) => a?.classId ?? null)
              .catch(() => null))
          : null,
        targetClassId: isGraduation ? null : (classId ?? null),
        targetSectionId: isGraduation ? null : (sectionId ?? null),
        targetBatchId: isGraduation ? null : (batchId ?? null),
        academicYear: isGraduation ? null : (academicYear ?? null),
        isGraduation,
        studentCount: promotions.length,
        succeeded,
        failed,
        skipped,
        rollNumberStrategy,
        reason: reason ?? null,
        payload: data as any,
        results: results as any,
        createdBy: userId,
      },
    });

    return { results, succeeded, skipped, failed, enrollmentSyncFailed, noFeeRule: !isGraduation && !targetFeeRule };
  }

  // Best-effort: mirrors a just-committed promotion/graduation into the
  // StudentEnrollment layer, the same way syncInitialEnrollment does for
  // createAdmission. Runs after each student's promotion transaction commits
  // (enrollment lives in its own transaction, see EnrollmentRepository.
  // createAndActivate — it can't be joined atomically with the one above).
  // Never blocks or fails a promotion: a skipped/failed result, an
  // unresolvable target academic year, or an enrollment-layer error just
  // means that one student's StudentEnrollment row doesn't get updated —
  // the promotion itself (admissions, GL, StudentProfile, ClassHistory)
  // already happened and stands regardless. It does return the error so the
  // caller can report the divergence instead of calling the promotion a
  // clean success; promoteStudents pre-flights the predictable conflicts
  // (see checkPromotionConflict) so reaching here is the unexpected case.
  private async syncPromotionEnrollment(
    studentId: string,
    studentResult: { success: boolean; skipped?: boolean },
    target: {
      isGraduation: boolean;
      classId?: string;
      batchId?: string;
      sectionId?: string;
      academicYearId: string | null;
      termId?: string | null;
      rolloverRunId?: string | null;
      promotionBatchId?: string | null;
      actorId: string;
    },
  ): Promise<string | null> {
    if (!studentResult.success || studentResult.skipped) return null;

    try {
      if (target.isGraduation) {
        await enrollmentService.graduateEnrollment(studentId);
        return null;
      }

      if (!target.academicYearId) return null;

      await enrollmentService.promoteEnrollment(
        {
          studentUserId: studentId,
          batchId: target.batchId!,
          classId: target.classId!,
          sectionId: target.sectionId || undefined,
          academicYearId: target.academicYearId,
          termId: target.termId ?? undefined,
          rolloverRunId: target.rolloverRunId ?? undefined,
          promotionBatchId: target.promotionBatchId ?? undefined,
        },
        target.actorId,
      );
      return null;
    } catch (error) {
      logServerError("accounting.promoteStudents.syncPromotionEnrollment", error, {
        studentId,
        classId: target.classId,
        batchId: target.batchId,
        isGraduation: target.isGraduation,
      });
      return (error as Error)?.message ?? "Enrollment record could not be updated";
    }
  }

  async reversePromotion(studentId: string, userId: string) {
    return accountingPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      const student = await tx.user.findUnique({
        where: { id: studentId },
        select: { id: true, fullname: true },
      });
      if (!student) throw createServiceError("Student not found", 404);

      // The most-recent active admission is the one that was created by the promotion.
      const newAdmission = await tx.accountingAdmission.findFirst({
        where: { studentUserId: studentId, status: "active" },
        orderBy: [{ admissionDate: "desc" }, { createdAt: "desc" }],
      });
      if (!newAdmission) throw createServiceError("No active admission found for this student", 404);

      // Guard: only reverse admissions that were created by a promotion (admissionFee=0, notes referencing promotion pattern, or check for source class change).
      // We detect this by confirming there is a preceding admission with status "promoted" for this student.
      const oldAdmission = await tx.accountingAdmission.findFirst({
        where: { studentUserId: studentId, status: "promoted" },
        orderBy: [{ admissionDate: "desc" }, { createdAt: "desc" }],
      });
      if (!oldAdmission) throw createServiceError("No promoted admission found to restore. This student may not have been promoted.", 422);

      // Guard: reject if the new admission has any charges or payments beyond the opening carry-forward entries.
      const postPromoEntries = await tx.accountingLedgerEntry.findMany({
        where: {
          admissionId: newAdmission.id,
          headKey: { notIn: ["opening_arrears", "opening_advance"] },
        },
        select: { id: true },
      });
      if (postPromoEntries.length > 0) {
        throw createServiceError(
          "Cannot reverse: the new admission has charges or payments beyond the opening carry-forward entries. Settle or void those first.",
          422,
        );
      }

      // Void carry-forward GL journal entries (sourceType: "promotion", sourceId: newAdmission.id).
      const promoJournals = await tx.journalEntry.findMany({
        where: { sourceType: "promotion", sourceId: newAdmission.id },
        select: { id: true, voucherNumber: true },
      });

      for (const journal of promoJournals) {
        // Mark original as reversed.
        await tx.journalEntry.update({
          where: { id: journal.id },
          data: { isReversed: true, reversedById: userId },
        });

        // Create a counter-entry (all debit/credit lines swapped).
        const originalLines = await tx.journalLine.findMany({
          where: { journalEntryId: journal.id },
          select: { accountId: true, debit: true, credit: true, description: true, partyType: true, partyId: true, partyLabel: true },
        });

        const reversalVoucher = await this.generateGLVoucherNumber(tx, "RV");
        await tx.journalEntry.create({
          data: {
            voucherNumber: reversalVoucher,
            voucherType: "RV",
            date: new Date(),
            memo: `Reversal of ${journal.voucherNumber} — promotion reversed for ${student.fullname}`,
            reference: newAdmission.admissionNo,
            sourceType: "promotion_reversal",
            sourceId: newAdmission.id,
            isPosted: true,
            createdById: userId,
            fiscalYearId,
            lines: {
              create: originalLines.map((l: any) => ({
                accountId: l.accountId,
                debit: l.credit,
                credit: l.debit,
                description: `Reversal: ${l.description ?? ""}`,
                partyType: l.partyType ?? undefined,
                partyId: l.partyId ?? undefined,
                partyLabel: l.partyLabel ?? undefined,
              })),
            },
          },
        });
      }

      // Void the carry-forward ledger entries on the new admission.
      await tx.accountingLedgerEntry.deleteMany({
        where: { admissionId: newAdmission.id },
      });

      // Soft-delete the new admission by marking it reversed.
      await tx.accountingAdmission.update({
        where: { id: newAdmission.id },
        data: { status: "reversed", updatedBy: userId },
      });

      // Reopen the old promoted admission.
      await tx.accountingAdmission.update({
        where: { id: oldAdmission.id },
        data: { status: "active", updatedBy: userId },
      });

      // Restore StudentProfile to the old admission's class/section/batch/year.
      const profileUpsert = await tx.studentProfile.upsert({
        where: { userId: studentId },
        update: {
          classId: oldAdmission.classId,
          sectionId: oldAdmission.sectionId ?? null,
          batchId: oldAdmission.batchId ?? null,
          academicYear: oldAdmission.academicYear ?? null,
          status: "ACTIVE",
          updatedBy: userId,
        },
        create: {
          userId: studentId,
          classId: oldAdmission.classId,
          sectionId: oldAdmission.sectionId ?? null,
          batchId: oldAdmission.batchId ?? null,
          academicYear: oldAdmission.academicYear ?? null,
          status: "ACTIVE",
          createdBy: userId,
          updatedBy: userId,
        },
      });

      await tx.studentTimelineEntry.create({
        data: {
          studentId: profileUpsert.id,
          title: "Promotion reversed",
          description: `Promotion to ${newAdmission.classId} was reversed. Restored to previous admission ${oldAdmission.admissionNo}.`,
          entryType: "promotion_reversed",
          category: "academic",
          priority: "high",
          occurredAt: new Date(),
          visibleToGuardian: false,
          isConfidential: true,
          metadata: {
            reversedAdmissionId: newAdmission.id,
            reversedAdmissionNo: newAdmission.admissionNo,
            restoredAdmissionId: oldAdmission.id,
            restoredAdmissionNo: oldAdmission.admissionNo,
          },
          createdBy: userId,
        },
      });

      await tx.classHistory.create({
        data: {
          studentUserId: studentId,
          fromClassId: newAdmission.classId,
          toClassId: oldAdmission.classId,
          changedBy: userId,
          reason: "correction",
        },
      });

      return {
        reversed: true,
        reversedAdmissionId: newAdmission.id,
        reversedAdmissionNo: newAdmission.admissionNo,
        restoredAdmissionId: oldAdmission.id,
        restoredAdmissionNo: oldAdmission.admissionNo,
      };
    });
  }
}

export { createServiceError, type ServiceError };
export const accountingService = new AccountingService();
