/**
 * Credit notes: numbered documents for a reduction of what a student owes.
 *  - AUTO: written when a scholarship discount lands on a bill that was
 *    already paid, so the released cash (now advance credit) has a document.
 *    The scholarship already posted the ledger and GL entries.
 *  - MANUAL: staff reduce billed charges of one period; this posts the
 *    discount entries, the DR 4500 / CR 1131 journal and moves any overpaid
 *    cash to advance credit.
 */

import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { nextVoucherNumber } from "../../lib/voucher-sequence";
import { resolveCurrentFiscalYearId } from "../../lib/current-fiscal-year";
import { accountingService } from "./accounting.service";
import { formatMonthRange } from "./billing-cycle";
import {
  ADMISSION_PERIOD,
  OPENING_BALANCE_PERIOD,
  comparePeriods,
  resolveEntryPeriod,
  roundCurrency,
} from "./ledger-balance";
import { rebalanceAllocations, type ReleasedCash } from "./scholarship-ledger.service";
import type { IssueCreditNoteInput } from "./credit-note.dto";

const db = prisma as any;
const TX_OPTIONS = { timeout: 60000, maxWait: 10000 };

type ServiceError = Error & { statusCode?: number };

const err = (msg: string, statusCode: number): ServiceError => {
  const e = new Error(msg) as ServiceError;
  e.statusCode = statusCode;
  return e;
};

export const periodLabel = (period: string) =>
  period === ADMISSION_PERIOD
    ? "Admission"
    : period === OPENING_BALANCE_PERIOD
      ? "Opening balance"
      : /^\d{4}-\d{2}$/.test(period)
        ? formatMonthRange(period, period)
        : period;

export interface CreditNoteLine {
  period: string;
  headKey: string;
  label: string;
  amount: number;
}

/** Next number in the school's credit-note series, e.g. "CN-2083-2084-0001". */
const nextCreditNoteNo = async (tx: any) => {
  const school = await tx.school.findUnique({
    where: { id: getCurrentSchoolId() },
    select: { creditNotePrefix: true },
  });
  return nextVoucherNumber(tx, getCurrentSchoolId(), school?.creditNotePrefix || "CN");
};

const studentNameOf = async (client: any, userId: string) =>
  (await client.user.findUnique({ where: { id: userId }, select: { fullname: true } }))?.fullname ||
  "Student";

const format = (row: any, studentName?: string) => ({
  id: row.id,
  creditNoteNo: row.creditNoteNo,
  admissionId: row.admissionId,
  admissionNo: row.admission?.admissionNo,
  studentUserId: row.studentUserId,
  studentName,
  kind: row.kind,
  reason: row.reason,
  amount: row.amount,
  lines: row.lines,
  createdAt: row.createdAt,
});

/** Net charge per head left in one period of an admission's ledger. */
const netByHead = (entries: any[], period: string) => {
  const net = new Map<string, { label: string; amount: number }>();
  for (const e of entries) {
    if (resolveEntryPeriod(e) !== period) continue;
    const isVoid = Boolean(e.metadata?.void);
    const prev = net.get(e.headKey) ?? { label: e.headKey, amount: 0 };
    if (e.entryType === "charge") {
      prev.amount = roundCurrency(prev.amount + e.amount);
      if (prev.label === e.headKey) prev.label = e.description;
    } else if (e.entryType === "discount") {
      prev.amount = roundCurrency(prev.amount - Math.abs(e.amount) * (isVoid ? -1 : 1));
    } else {
      continue;
    }
    net.set(e.headKey, prev);
  }
  return net;
};

class CreditNoteService {
  /** Documents cash a discount released from paid bills; nothing when none was released. */
  async issueAuto(
    tx: any,
    params: { admission: any; released: ReleasedCash[]; reason: string; actorId: string },
  ) {
    const amount = roundCurrency(params.released.reduce((s, r) => s + r.amount, 0));
    if (amount <= 0) return null;
    return tx.creditNote.create({
      data: {
        creditNoteNo: await nextCreditNoteNo(tx),
        admissionId: params.admission.id,
        studentUserId: params.admission.studentUserId,
        kind: "AUTO",
        reason: params.reason,
        amount,
        lines: params.released.map((r) => ({
          period: r.period,
          headKey: "advance",
          label: `Paid bill ${periodLabel(r.period)} moved to advance credit`,
          amount: r.amount,
        })),
        createdBy: params.actorId,
      },
    });
  }

  async issueManual(studentUserId: string, input: IssueCreditNoteInput, actorId: string) {
    return db.$transaction(async (tx: any) => {
      const admission = input.admissionId
        ? await tx.accountingAdmission.findFirst({ where: { id: input.admissionId, studentUserId } })
        : await tx.accountingAdmission.findFirst({
            where: { studentUserId, status: "active" },
            orderBy: { admissionDate: "desc" },
          });
      if (!admission) throw err("No fee account found for this student", 404);

      await tx.$queryRaw`SELECT id FROM "AccountingAdmission" WHERE id = ${admission.id} FOR UPDATE`;
      const current = await tx.accountingAdmission.findUnique({ where: { id: admission.id } });
      const entries = await tx.accountingLedgerEntry.findMany({ where: { admissionId: admission.id } });
      const available = netByHead(entries, input.period);
      if (available.size === 0) throw err(`Nothing has been billed for ${periodLabel(input.period)}`, 422);

      const lines: CreditNoteLine[] = input.lines.map((line) => {
        const head = available.get(line.headKey);
        if (!head || head.amount <= 0) {
          throw err(`${line.headKey} was not billed for ${periodLabel(input.period)}`, 422);
        }
        if (line.amount > head.amount) {
          throw err(`At most Rs ${head.amount} of ${head.label} can be credited for ${periodLabel(input.period)}`, 422);
        }
        return { period: input.period, headKey: line.headKey, label: head.label, amount: roundCurrency(line.amount) };
      });
      const amount = roundCurrency(lines.reduce((s, l) => s + l.amount, 0));

      const [creditNoteNo, fiscalYearId] = await Promise.all([
        nextCreditNoteNo(tx),
        resolveCurrentFiscalYearId(tx),
      ]);
      let running = current.currentBalance;
      for (const line of lines) {
        running = roundCurrency(running - line.amount);
        await tx.accountingLedgerEntry.create({
          data: {
            admissionId: admission.id,
            studentUserId: admission.studentUserId,
            classId: admission.classId,
            sectionId: admission.sectionId || null,
            batchId: admission.batchId || null,
            academicYear: admission.academicYear,
            academicYearId: admission.academicYearId ?? null,
            entryType: "discount",
            headKey: line.headKey,
            description: `Credit note ${creditNoteNo}: ${line.label}`,
            amount: -line.amount,
            runningBalance: running,
            period: input.period,
            entryDate: new Date(),
            metadata: {
              source: "credit_note",
              creditNoteNo,
              ...(/^\d{4}-\d{2}$/.test(input.period) && { billingMonth: input.period }),
            },
            createdBy: actorId,
            fiscalYearId,
          },
        });
      }
      await tx.accountingAdmission.update({
        where: { id: admission.id },
        data: {
          totalDiscounts: roundCurrency(current.totalDiscounts + amount),
          currentBalance: running,
          updatedBy: actorId,
        },
      });

      const studentName = await studentNameOf(tx, admission.studentUserId);
      const journalEntryId = await accountingService.postScholarshipGL(tx, {
        admissionId: admission.id,
        admissionNo: admission.admissionNo,
        studentId: admission.studentUserId,
        studentName,
        amount,
        entryDate: new Date(),
        actorId,
        memo: `Credit note ${creditNoteNo}`,
        sourceType: "credit_note",
      });
      await rebalanceAllocations(tx, admission.id, actorId);

      const note = await tx.creditNote.create({
        data: {
          creditNoteNo,
          admissionId: admission.id,
          studentUserId: admission.studentUserId,
          kind: "MANUAL",
          reason: input.reason,
          amount,
          lines,
          journalEntryId,
          createdBy: actorId,
        },
        include: { admission: { select: { admissionNo: true } } },
      });
      return format(note, studentName);
    }, TX_OPTIONS);
  }

  /** Billed periods of the active admission with what is still creditable per head. */
  async listCreditable(studentUserId: string) {
    const admission = await db.accountingAdmission.findFirst({
      where: { studentUserId, status: "active" },
      orderBy: { admissionDate: "desc" },
      select: { id: true },
    });
    if (!admission) return [];

    const entries = await db.accountingLedgerEntry.findMany({ where: { admissionId: admission.id } });
    const periods = [...new Set(entries.map((e: any) => resolveEntryPeriod(e)))] as string[];
    return periods
      .sort(comparePeriods)
      .map((period) => ({
        period,
        label: periodLabel(period),
        heads: [...netByHead(entries, period)]
          .filter(([, head]) => head.amount > 0)
          .map(([headKey, head]) => ({ headKey, label: head.label, amount: head.amount })),
      }))
      .filter((p) => p.heads.length > 0);
  }

  async listForStudent(studentUserId: string) {
    const [rows, studentName] = await Promise.all([
      db.creditNote.findMany({
        where: { studentUserId },
        orderBy: { createdAt: "desc" },
        include: { admission: { select: { admissionNo: true } } },
      }),
      studentNameOf(db, studentUserId),
    ]);
    return rows.map((r: any) => format(r, studentName));
  }
}

export const creditNoteService = new CreditNoteService();
