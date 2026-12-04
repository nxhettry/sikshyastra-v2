/**
 * Refunds of a student's advance credit (cash paid but not owed on any bill).
 * Posts a "refund" ledger entry that lowers the gross paid total, the journal
 * DR Student Receivable (1131) / CR Cash (1111) or Bank (1121), and a
 * numbered refund voucher.
 */

import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { nextVoucherNumber } from "../../lib/voucher-sequence";
import { resolveCurrentFiscalYearId } from "../../lib/current-fiscal-year";
import {
  GL_CODE_STUDENT_RECEIVABLE,
  generateGLVoucherNumber,
  resolveGLAccountByCode,
} from "./accounting-helpers";
import { deriveLedgerBalance, roundCurrency } from "./ledger-balance";
import type { RefundAdvanceInput } from "./fee-refund.dto";

const db = prisma as any;
const TX_OPTIONS = { timeout: 60000, maxWait: 10000 };
const GL_CODE_CASH = "1111";
const GL_CODE_BANK = "1121";

type ServiceError = Error & { statusCode?: number };

const err = (msg: string, statusCode: number): ServiceError => {
  const e = new Error(msg) as ServiceError;
  e.statusCode = statusCode;
  return e;
};

const studentNameOf = async (client: any, userId: string) =>
  (await client.user.findUnique({ where: { id: userId }, select: { fullname: true } }))?.fullname ||
  "Student";

const format = (row: any, studentName?: string) => ({
  id: row.id,
  refundNo: row.refundNo,
  admissionId: row.admissionId,
  admissionNo: row.admission?.admissionNo,
  studentUserId: row.studentUserId,
  studentName,
  amount: row.amount,
  paymentMethod: row.paymentMethod,
  reference: row.reference,
  reason: row.reason,
  createdAt: row.createdAt,
});

const postRefundGL = async (
  tx: any,
  params: {
    admission: any;
    refundNo: string;
    studentName: string;
    amount: number;
    paymentMethod: string;
    actorId: string;
    fiscalYearId: string;
  },
): Promise<string | null> => {
  const cashCode = params.paymentMethod === "cash" ? GL_CODE_CASH : GL_CODE_BANK;
  const [arAccount, cashAccount] = await Promise.all([
    resolveGLAccountByCode(tx, GL_CODE_STUDENT_RECEIVABLE),
    resolveGLAccountByCode(tx, cashCode),
  ]);
  if (!arAccount || !cashAccount) {
    if ((await tx.account.count()) === 0) return null;
    throw err(
      `GL account ${!arAccount ? GL_CODE_STUDENT_RECEIVABLE : cashCode} is missing or inactive; restore it before refunding.`,
      422,
    );
  }
  const memo = `Fee refund ${params.refundNo} — ${params.studentName}`;
  const entry = await tx.journalEntry.create({
    data: {
      voucherNumber: await generateGLVoucherNumber(tx, "PV"),
      voucherType: "PV",
      date: new Date(),
      memo,
      narration: `${memo} (${params.admission.admissionNo})`,
      reference: params.refundNo,
      sourceType: "fee_refund",
      sourceId: params.admission.id,
      isPosted: true,
      createdById: params.actorId,
      fiscalYearId: params.fiscalYearId,
      lines: {
        create: [
          {
            accountId: arAccount.id,
            debit: params.amount,
            credit: 0,
            description: memo,
            partyType: "STUDENT",
            partyId: params.admission.studentUserId,
            partyLabel: params.studentName,
          },
          { accountId: cashAccount.id, debit: 0, credit: params.amount, description: memo },
        ],
      },
    },
  });
  return entry.id;
};

class FeeRefundService {
  async refundAdvance(studentUserId: string, input: RefundAdvanceInput, actorId: string) {
    return db.$transaction(async (tx: any) => {
      const admission = await tx.accountingAdmission.findFirst({
        where: { studentUserId, ...(input.admissionId ? { id: input.admissionId } : { status: "active" }) },
        orderBy: { admissionDate: "desc" },
      });
      if (!admission) throw err("No fee account found for this student", 404);

      await tx.$queryRaw`SELECT id FROM "AccountingAdmission" WHERE id = ${admission.id} FOR UPDATE`;
      const [current, entries, allocations] = await Promise.all([
        tx.accountingAdmission.findUnique({ where: { id: admission.id } }),
        tx.accountingLedgerEntry.findMany({ where: { admissionId: admission.id } }),
        tx.accountingPaymentAllocation.findMany({ where: { admissionId: admission.id } }),
      ]);
      const { advanceCredit } = deriveLedgerBalance({ entries, allocations });
      const amount = roundCurrency(input.amount);
      if (amount > advanceCredit) {
        throw err(
          advanceCredit > 0
            ? `Only Rs ${advanceCredit} of advance credit can be refunded`
            : "This student has no advance credit to refund",
          422,
        );
      }

      const school = await tx.school.findUnique({
        where: { id: getCurrentSchoolId() },
        select: { refundPrefix: true },
      });
      const [refundNo, fiscalYearId, studentName] = await Promise.all([
        nextVoucherNumber(tx, getCurrentSchoolId(), school?.refundPrefix || "RF"),
        resolveCurrentFiscalYearId(tx),
        studentNameOf(tx, admission.studentUserId),
      ]);
      const runningBalance = roundCurrency(current.currentBalance + amount);

      const ledgerEntry = await tx.accountingLedgerEntry.create({
        data: {
          admissionId: admission.id,
          studentUserId: admission.studentUserId,
          classId: admission.classId,
          sectionId: admission.sectionId || null,
          batchId: admission.batchId || null,
          academicYear: admission.academicYear,
          academicYearId: admission.academicYearId ?? null,
          entryType: "refund",
          headKey: "other",
          description: `Refund ${refundNo}: ${input.reason}`,
          amount,
          runningBalance,
          entryDate: new Date(),
          metadata: { source: "fee_refund", refundNo, paymentMethod: input.paymentMethod },
          createdBy: actorId,
          fiscalYearId,
        },
      });
      await tx.accountingAdmission.update({
        where: { id: admission.id },
        data: {
          totalPaid: roundCurrency(current.totalPaid - amount),
          currentBalance: runningBalance,
          updatedBy: actorId,
        },
      });
      const journalEntryId = await postRefundGL(tx, {
        admission,
        refundNo,
        studentName,
        amount,
        paymentMethod: input.paymentMethod,
        actorId,
        fiscalYearId,
      });

      const refund = await tx.feeRefund.create({
        data: {
          refundNo,
          admissionId: admission.id,
          studentUserId: admission.studentUserId,
          amount,
          paymentMethod: input.paymentMethod,
          reference: input.reference || null,
          reason: input.reason,
          ledgerEntryId: ledgerEntry.id,
          journalEntryId,
          createdBy: actorId,
        },
        include: { admission: { select: { admissionNo: true } } },
      });
      return format(refund, studentName);
    }, TX_OPTIONS);
  }

  async listForStudent(studentUserId: string) {
    const [rows, studentName] = await Promise.all([
      db.feeRefund.findMany({
        where: { studentUserId },
        orderBy: { createdAt: "desc" },
        include: { admission: { select: { admissionNo: true } } },
      }),
      studentNameOf(db, studentUserId),
    ]);
    return rows.map((r: any) => format(r, studentName));
  }
}

export const feeRefundService = new FeeRefundService();
