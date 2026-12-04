/**
 * Student security deposit ("dharauti") sub-ledger.
 *
 * A deposit is a liability the school owes the student back — not a fee
 * charge — so it never touches AccountingLedgerEntry/admission.currentBalance
 * on its own. It lives in its own append-only DharautiTransaction log, keyed
 * on studentUserId so it survives promotions/year rollovers, and every
 * action posts a balanced GL JV against 2150 (Student Security Deposits).
 *
 * Five actions, each independently triggered by the accountant — nothing
 * here auto-fires off a student's enrollment/status change:
 *   - deposit          DR Cash/Bank        CR 2150
 *   - settleAgainstDues DR 2150            CR 1131 Student Receivable
 *                       (+ writes a normal AccountingLedgerEntry "payment"
 *                       and AccountingPaymentAllocation rows, exactly like
 *                       recordCollection, so the fee ledger and reconcile
 *                       invariant stay correct)
 *   - forfeit          DR 2150            CR 4450 Forfeited Deposits Income
 *   - refund           DR 2150            CR Cash/Bank
 *   - voidDeposit       reverses a wrongly-entered deposit (non-destructive,
 *                       same recipe as voidCollection)
 */
import { accountingPrisma } from "./accounting.repo";
import { ensureDharautiAccount } from "./dharauti-accounts";
import { resolveCurrentFiscalYearId } from "../../lib/current-fiscal-year";
import {
  DepositDharautiInput,
  ForfeitDharautiInput,
  RefundDharautiInput,
  SettleDharautiInput,
} from "./dharauti.dto";
import {
  deriveLedgerBalance,
  planAllocations,
  roundCurrency,
} from "./ledger-balance";
import {
  GL_CODE_STUDENT_RECEIVABLE,
  generateGLVoucherNumber,
  resolveGLAccountByCode,
} from "./accounting-helpers";

// Matches the createServiceError/ServiceError convention duplicated locally
// in every feature service file in this codebase rather than importing
// across feature files.
type ServiceError = Error & { statusCode?: number; details?: unknown };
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

const GL_CODE_DHARAUTI_PAYABLE = "2150";
const GL_CODE_FORFEITED_DEPOSITS_INCOME = "4450";
const GL_CODE_CASH = "1111";
const GL_CODE_BANK = "1121";

function paymentMethodToGLCode(method: string): string {
  return method === "cash" ? GL_CODE_CASH : GL_CODE_BANK;
}

async function requireStudent(tx: any, studentUserId: string) {
  const student = await tx.user.findUnique({
    where: { id: studentUserId },
    select: { id: true, fullname: true, role: true },
  });
  if (!student || student.role !== "student") {
    throw createServiceError("Student not found", 404);
  }
  return student;
}

// Most recent row's runningBalance is the current dharauti balance — the
// void reversal for a voided deposit is a later row in the same chain, so
// this needs no isVoided filtering (mirrors how AccountingLedgerEntry's
// running balance already nets a void pair via the reversal entry).
async function getCurrentBalance(tx: any, studentUserId: string) {
  const last = await tx.dharautiTransaction.findFirst({
    where: { studentUserId },
    orderBy: { createdAt: "desc" },
  });
  return last?.runningBalance ?? 0;
}

async function resolveRequiredAccount(tx: any, code: string, label: string) {
  const account = await resolveGLAccountByCode(tx, code)
    ?? await ensureDharautiAccount(tx, code);
  if (!account) {
    throw createServiceError(
      `Chart of accounts is missing an active ${label} (${code}) — load the default chart or enable the account in Chart of Accounts`,
      500,
    );
  }
  return account;
}

/**
 * Mirrors a general-ledger journal reversal onto the Dharauti sub-ledger.
 *
 * `GeneralLedgerService.reverseJournalEntry` only flips GL lines, so a student
 * balance would silently drift from account 2150 whenever a dharauti JV was
 * reversed from the Journals screen. This helper appends the matching
 * DharautiTransaction reversal (and, for a settlement, reverses the fee-ledger
 * payment it created) inside the caller's existing transaction, so both
 * ledgers always move together or not at all.
 *
 * Returns null when the reversed journal wasn't posted by Dharauti.
 */
export async function reverseDharautiForJournalEntry(
  tx: any,
  params: {
    originalJournalEntryId: string;
    reversalJournalEntryId: string;
    actorId?: string;
    fiscalYearId: string;
  },
) {
  const { originalJournalEntryId, reversalJournalEntryId, actorId, fiscalYearId } = params;

  const linked = await tx.dharautiTransaction.findFirst({
    where: { journalEntryId: originalJournalEntryId },
  });
  if (!linked) return null;

  const linkedMeta = (linked.metadata ?? {}) as Record<string, unknown>;
  const latest = await tx.dharautiTransaction.findFirst({
    where: { studentUserId: linked.studentUserId },
    orderBy: { createdAt: "desc" },
  });
  const currentBalance = latest?.runningBalance ?? 0;

  if (linked.type === "deposit") {
    if (linked.isVoided) {
      throw createServiceError("This dharauti deposit is already voided", 400);
    }
    if (roundCurrency(currentBalance - linked.amount) < 0) {
      throw createServiceError(
        "Cannot reverse — part of this deposit has already been settled, forfeited, or refunded",
        400,
      );
    }
  }

  // A settlement also reduced the student's fee-ledger balance. Reverse that
  // payment entry (and its bucket allocations) with the same void recipe
  // voidCollection uses, otherwise restoring dharauti would leave the fee
  // ledger and admission.currentBalance understated.
  if (linked.type === "settlement") {
    const admissionId =
      typeof linkedMeta.admissionId === "string" ? linkedMeta.admissionId : null;
    const ledgerEntryId =
      typeof linkedMeta.ledgerEntryId === "string" ? linkedMeta.ledgerEntryId : null;

    if (admissionId && ledgerEntryId) {
      await tx.$queryRaw`SELECT id FROM "AccountingAdmission" WHERE id = ${admissionId} FOR UPDATE`;
      const admission = await tx.accountingAdmission.findUnique({
        where: { id: admissionId },
      });
      const originalEntry = await tx.accountingLedgerEntry.findUnique({
        where: { id: ledgerEntryId },
      });

      if (
        admission &&
        originalEntry &&
        originalEntry.admissionId === admission.id &&
        originalEntry.entryType === "payment"
      ) {
        const originalEntryMeta = (originalEntry.metadata ?? {}) as Record<string, unknown>;
        if (!originalEntryMeta.voided) {
          const advance = Math.abs(originalEntry.amount);
          const reversedPayment = await tx.accountingLedgerEntry.create({
            data: {
              admissionId: admission.id,
              studentUserId: originalEntry.studentUserId,
              classId: originalEntry.classId,
              sectionId: originalEntry.sectionId || null,
              batchId: originalEntry.batchId || null,
              academicYear: originalEntry.academicYear,
              entryType: "payment",
              headKey: originalEntry.headKey,
              description: `Reversal: ${originalEntry.description || "dharauti settlement"}`,
              amount: -advance,
              runningBalance: roundCurrency(admission.currentBalance + advance),
              period: originalEntry.period,
              entryDate: new Date(),
              createdBy: actorId ?? null,
              fiscalYearId,
              metadata: { void: true, voidsEntryId: originalEntry.id },
            },
          });

          const allocations = await tx.accountingPaymentAllocation.findMany({
            where: { paymentEntryId: originalEntry.id },
          });
          for (const alloc of allocations) {
            await tx.accountingPaymentAllocation.create({
              data: {
                admissionId: admission.id,
                studentUserId: admission.studentUserId,
                paymentEntryId: reversedPayment.id,
                period: alloc.period,
                amount: -alloc.amount,
                createdBy: actorId ?? null,
              },
            });
          }

          await tx.accountingLedgerEntry.update({
            where: { id: originalEntry.id },
            data: { metadata: { ...originalEntryMeta, voided: true } },
          });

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

          await tx.accountingAdmission.update({
            where: { id: admission.id },
            data: {
              totalCharges: derived.totalCharges,
              totalDiscounts: derived.totalDiscounts,
              totalPaid: derived.totalPaid,
              currentBalance: derived.currentBalance,
              updatedBy: actorId ?? null,
            },
          });
        }
      }
    }
  }

  // Reversing a prior deposit void (or a deposit reversal) reinstates the
  // original deposit and clears its reversed journal flag, so history reads
  // correctly rather than showing a still-voided deposit with a live balance.
  const reinstateId =
    linked.type === "void" && typeof linkedMeta.voidsTransactionId === "string"
      ? linkedMeta.voidsTransactionId
      : linked.type === "reversal" && typeof linkedMeta.reversesTransactionId === "string"
        ? linkedMeta.reversesTransactionId
        : null;

  if (reinstateId) {
    const original = await tx.dharautiTransaction.findUnique({
      where: { id: reinstateId },
    });
    if (original?.type === "deposit" && original.isVoided) {
      await tx.dharautiTransaction.update({
        where: { id: original.id },
        data: {
          isVoided: false,
          voidedAt: null,
          voidedById: null,
          voidReason: null,
        },
      });
      if (original.journalEntryId) {
        await tx.journalEntry.update({
          where: { id: original.journalEntryId },
          data: { isReversed: false, reversedById: null },
        });
      }
    }
  }

  // A settlement reversal cannot itself be reversed without re-posting the
  // payment it undoes; block that chain rather than leave the fee ledger and
  // dharauti out of step.
  if (
    linked.type === "reversal" &&
    linkedMeta.reversesTransactionType === "settlement"
  ) {
    throw createServiceError(
      "Cannot reverse a settlement reversal — post a new dharauti settlement instead",
      400,
    );
  }

  const reversalAmount = roundCurrency(-linked.amount);
  const balance = roundCurrency(currentBalance + reversalAmount);

  const transaction = await tx.dharautiTransaction.create({
    data: {
      studentUserId: linked.studentUserId,
      type: "reversal",
      amount: reversalAmount,
      runningBalance: balance,
      description: `Journal reversal — ${linked.type}${
        linked.description ? `: ${linked.description}` : ""
      }`,
      journalEntryId: reversalJournalEntryId,
      fiscalYearId,
      createdBy: actorId ?? null,
      metadata: {
        reversesTransactionId: linked.id,
        reversesTransactionType: linked.type,
        reversesJournalEntryId: originalJournalEntryId,
      },
    },
  });

  if (linked.type === "deposit") {
    await tx.dharautiTransaction.update({
      where: { id: linked.id },
      data: {
        isVoided: true,
        voidedAt: new Date(),
        voidedById: actorId ?? null,
        voidReason: "Journal entry reversed",
      },
    });
  }

  return {
    transactionId: transaction.id,
    balance: transaction.runningBalance,
    type: linked.type,
  };
}

class DharautiService {
  async getStudentSummary(studentUserId: string) {
    const balance = await getCurrentBalance(accountingPrisma, studentUserId);
    const transactions = await accountingPrisma.dharautiTransaction.findMany({
      where: { studentUserId },
      orderBy: { createdAt: "desc" },
    });
    return { studentUserId, balance, transactions };
  }

  async deposit(data: DepositDharautiInput, actorId: string) {
    return accountingPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      const student = await requireStudent(tx, data.studentUserId);
      const amount = roundCurrency(data.amount);

      const cashBankAccount = await resolveRequiredAccount(
        tx,
        paymentMethodToGLCode(data.paymentMethod),
        "the cash/bank account",
      );
      const dharautiAccount = await resolveRequiredAccount(
        tx,
        GL_CODE_DHARAUTI_PAYABLE,
        "Student Security Deposits",
      );

      const voucherNumber = await generateGLVoucherNumber(tx, "RV");
      const description =
        data.notes?.trim() || `Dharauti deposit — ${student.fullname}`;
      const journalEntry = await tx.journalEntry.create({
        data: {
          voucherNumber,
          voucherType: "RV",
          date: new Date(),
          memo: `Dharauti deposit — ${student.fullname}`,
          narration: description,
          sourceType: "dharauti_deposit",
          sourceId: student.id,
          isPosted: true,
          createdById: actorId,
          fiscalYearId,
          lines: {
            create: [
              {
                accountId: cashBankAccount.id,
                debit: amount,
                credit: 0,
                description,
              },
              {
                accountId: dharautiAccount.id,
                debit: 0,
                credit: amount,
                description,
                partyType: "STUDENT",
                partyId: student.id,
                partyLabel: student.fullname,
              },
            ],
          },
        },
      });

      const previousBalance = await getCurrentBalance(tx, student.id);
      const transaction = await tx.dharautiTransaction.create({
        data: {
          studentUserId: student.id,
          type: "deposit",
          amount,
          runningBalance: roundCurrency(previousBalance + amount),
          paymentMethod: data.paymentMethod,
          description,
          journalEntryId: journalEntry.id,
          fiscalYearId,
          createdBy: actorId,
        },
      });

      return { transaction, balance: transaction.runningBalance };
    });
  }

  async settleAgainstDues(data: SettleDharautiInput, actorId: string) {
    return accountingPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      const student = await requireStudent(tx, data.studentUserId);
      const amount = roundCurrency(data.amount);

      const dharautiBalance = await getCurrentBalance(tx, student.id);
      if (amount > dharautiBalance) {
        throw createServiceError(
          "Amount exceeds the student's available dharauti balance",
          400,
        );
      }

      const admissionRef = await tx.accountingAdmission.findFirst({
        where: { studentUserId: student.id, status: "active" },
        orderBy: [{ admissionDate: "desc" }, { createdAt: "desc" }],
        select: { id: true },
      });
      if (!admissionRef) {
        throw createServiceError(
          "No active admission found for this student",
          404,
        );
      }

      // Row-level lock — same rationale as recordCollection: block a
      // concurrent collection/void on this admission until we commit.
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
      if (amount > admission.currentBalance) {
        throw createServiceError(
          "Amount exceeds the student's outstanding dues",
          400,
        );
      }

      const description = `Dharauti settled against dues — ${student.fullname}`;
      const paymentLedgerEntry = await tx.accountingLedgerEntry.create({
        data: {
          admissionId: admission.id,
          studentUserId: admission.studentUserId,
          classId: admission.classId,
          sectionId: admission.sectionId || null,
          batchId: admission.batchId || null,
          academicYear: admission.academicYear,
          entryType: "payment",
          headKey: "other",
          description,
          amount,
          runningBalance: roundCurrency(admission.currentBalance - amount),
          entryDate: new Date(),
          createdBy: actorId,
          fiscalYearId,
          metadata: { source: "dharauti_settlement" },
        },
      });

      const allEntries = await tx.accountingLedgerEntry.findMany({
        where: { admissionId: admission.id },
      });
      const existingAllocations = await tx.accountingPaymentAllocation.findMany({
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

      const { allocations } = planAllocations({
        amount,
        buckets: derived.buckets,
        target: "auto",
      });
      for (const alloc of allocations) {
        await tx.accountingPaymentAllocation.create({
          data: {
            admissionId: admission.id,
            studentUserId: admission.studentUserId,
            paymentEntryId: paymentLedgerEntry.id,
            period: alloc.period,
            amount: alloc.amount,
            createdBy: actorId,
          },
        });
      }

      const updatedAdmission = await tx.accountingAdmission.update({
        where: { id: admission.id },
        data: {
          totalCharges: derived.totalCharges,
          totalDiscounts: derived.totalDiscounts,
          totalPaid: derived.totalPaid,
          currentBalance: derived.currentBalance,
          updatedBy: actorId,
        },
      });

      const dharautiAccount = await resolveRequiredAccount(
        tx,
        GL_CODE_DHARAUTI_PAYABLE,
        "Student Security Deposits",
      );
      const receivableAccount = await resolveRequiredAccount(
        tx,
        GL_CODE_STUDENT_RECEIVABLE,
        "Student Fees Receivable",
      );
      const voucherNumber = await generateGLVoucherNumber(tx, "JV");
      const journalEntry = await tx.journalEntry.create({
        data: {
          voucherNumber,
          voucherType: "JV",
          date: new Date(),
          memo: `Dharauti settlement — ${student.fullname}`,
          narration: description,
          sourceType: "dharauti_settlement",
          sourceId: student.id,
          isPosted: true,
          createdById: actorId,
          fiscalYearId,
          lines: {
            create: [
              {
                accountId: dharautiAccount.id,
                debit: amount,
                credit: 0,
                description,
                partyType: "STUDENT",
                partyId: student.id,
                partyLabel: student.fullname,
              },
              {
                accountId: receivableAccount.id,
                debit: 0,
                credit: amount,
                description,
                partyType: "STUDENT",
                partyId: student.id,
                partyLabel: student.fullname,
              },
            ],
          },
        },
      });

      const transaction = await tx.dharautiTransaction.create({
        data: {
          studentUserId: student.id,
          type: "settlement",
          amount: -amount,
          runningBalance: roundCurrency(dharautiBalance - amount),
          description,
          journalEntryId: journalEntry.id,
          fiscalYearId,
          createdBy: actorId,
          metadata: { admissionId: admission.id, ledgerEntryId: paymentLedgerEntry.id },
        },
      });

      return {
        transaction,
        balance: transaction.runningBalance,
        admission: {
          id: updatedAdmission.id,
          currentBalance: updatedAdmission.currentBalance,
        },
      };
    });
  }

  async forfeit(data: ForfeitDharautiInput, actorId: string) {
    return accountingPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      const student = await requireStudent(tx, data.studentUserId);
      const amount = roundCurrency(data.amount);

      const balance = await getCurrentBalance(tx, student.id);
      if (amount > balance) {
        throw createServiceError(
          "Amount exceeds the student's available dharauti balance",
          400,
        );
      }

      const dharautiAccount = await resolveRequiredAccount(
        tx,
        GL_CODE_DHARAUTI_PAYABLE,
        "Student Security Deposits",
      );
      const incomeAccount = await resolveRequiredAccount(
        tx,
        GL_CODE_FORFEITED_DEPOSITS_INCOME,
        "Forfeited Deposits Income",
      );

      const description =
        data.reason?.trim() || `Dharauti forfeited — ${student.fullname}`;
      const voucherNumber = await generateGLVoucherNumber(tx, "JV");
      const journalEntry = await tx.journalEntry.create({
        data: {
          voucherNumber,
          voucherType: "JV",
          date: new Date(),
          memo: `Dharauti forfeiture — ${student.fullname}`,
          narration: description,
          sourceType: "dharauti_forfeiture",
          sourceId: student.id,
          isPosted: true,
          createdById: actorId,
          fiscalYearId,
          lines: {
            create: [
              {
                accountId: dharautiAccount.id,
                debit: amount,
                credit: 0,
                description,
                partyType: "STUDENT",
                partyId: student.id,
                partyLabel: student.fullname,
              },
              {
                accountId: incomeAccount.id,
                debit: 0,
                credit: amount,
                description,
              },
            ],
          },
        },
      });

      const transaction = await tx.dharautiTransaction.create({
        data: {
          studentUserId: student.id,
          type: "forfeiture",
          amount: -amount,
          runningBalance: roundCurrency(balance - amount),
          description,
          journalEntryId: journalEntry.id,
          fiscalYearId,
          createdBy: actorId,
        },
      });

      return { transaction, balance: transaction.runningBalance };
    });
  }

  async refund(data: RefundDharautiInput, actorId: string) {
    return accountingPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      const student = await requireStudent(tx, data.studentUserId);
      const amount = roundCurrency(data.amount);

      const balance = await getCurrentBalance(tx, student.id);
      if (amount > balance) {
        throw createServiceError(
          "Amount exceeds the student's available dharauti balance",
          400,
        );
      }

      const dharautiAccount = await resolveRequiredAccount(
        tx,
        GL_CODE_DHARAUTI_PAYABLE,
        "Student Security Deposits",
      );
      const cashBankAccount = await resolveRequiredAccount(
        tx,
        paymentMethodToGLCode(data.paymentMethod),
        "the cash/bank account",
      );

      const description =
        data.notes?.trim() || `Dharauti refunded — ${student.fullname}`;
      const voucherNumber = await generateGLVoucherNumber(tx, "PV");
      const journalEntry = await tx.journalEntry.create({
        data: {
          voucherNumber,
          voucherType: "PV",
          date: new Date(),
          memo: `Dharauti refund — ${student.fullname}`,
          narration: description,
          sourceType: "dharauti_refund",
          sourceId: student.id,
          isPosted: true,
          createdById: actorId,
          fiscalYearId,
          lines: {
            create: [
              {
                accountId: dharautiAccount.id,
                debit: amount,
                credit: 0,
                description,
                partyType: "STUDENT",
                partyId: student.id,
                partyLabel: student.fullname,
              },
              {
                accountId: cashBankAccount.id,
                debit: 0,
                credit: amount,
                description,
              },
            ],
          },
        },
      });

      const transaction = await tx.dharautiTransaction.create({
        data: {
          studentUserId: student.id,
          type: "refund",
          amount: -amount,
          runningBalance: roundCurrency(balance - amount),
          paymentMethod: data.paymentMethod,
          description,
          journalEntryId: journalEntry.id,
          fiscalYearId,
          createdBy: actorId,
        },
      });

      return { transaction, balance: transaction.runningBalance };
    });
  }

  async voidDeposit(transactionId: string, actorId: string, reason?: string) {
    return accountingPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      const original = await tx.dharautiTransaction.findUnique({
        where: { id: transactionId },
      });
      if (!original) {
        throw createServiceError("Dharauti transaction not found", 404);
      }
      if (original.type !== "deposit") {
        throw createServiceError("Only a deposit entry can be voided", 400);
      }
      if (original.isVoided) {
        throw createServiceError("This deposit is already voided", 400);
      }

      const balance = await getCurrentBalance(tx, original.studentUserId);
      if (roundCurrency(balance - original.amount) < 0) {
        throw createServiceError(
          "Cannot void — part of this deposit has already been settled, forfeited, or refunded",
          400,
        );
      }

      let reversingJournalId: string | null = null;
      if (original.journalEntryId) {
        const originalJournal = await tx.journalEntry.findUnique({
          where: { id: original.journalEntryId },
          include: { lines: true },
        });
        if (originalJournal && !originalJournal.isReversed) {
          const voucherNumber = await generateGLVoucherNumber(
            tx,
            originalJournal.voucherType,
          );
          const reversingEntry = await tx.journalEntry.create({
            data: {
              voucherNumber,
              voucherType: originalJournal.voucherType,
              date: new Date(),
              memo: `Void of ${originalJournal.voucherNumber} (dharauti deposit)`,
              narration: `Reversal for voided dharauti deposit`,
              sourceType: "dharauti_deposit_void",
              sourceId: original.studentUserId,
              isPosted: true,
              createdById: actorId,
              fiscalYearId,
              lines: {
                create: originalJournal.lines.map((line: any) => ({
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
            where: { id: originalJournal.id },
            data: { isReversed: true, reversedById: reversingEntry.id },
          });
          reversingJournalId = reversingEntry.id;
        }
      }

      const transaction = await tx.dharautiTransaction.create({
        data: {
          studentUserId: original.studentUserId,
          type: "void",
          amount: -original.amount,
          runningBalance: roundCurrency(balance - original.amount),
          description: `Void: reversal of dharauti deposit`,
          journalEntryId: reversingJournalId,
          fiscalYearId,
          createdBy: actorId,
          metadata: { voidsTransactionId: original.id },
        },
      });

      await tx.dharautiTransaction.update({
        where: { id: original.id },
        data: {
          isVoided: true,
          voidedAt: new Date(),
          voidedById: actorId,
          voidReason: reason || null,
        },
      });

      return { transaction, balance: transaction.runningBalance };
    });
  }

  // Every student with a non-zero dharauti balance, grouped by their current
  // class/section/batch (from StudentEnrollment — a deposit persists across
  // promotions, so a student's class is resolved live, not frozen on the
  // transaction). Students with no CURRENT enrollment (already graduated or
  // left) are grouped separately — a lingering balance for an exited student
  // is exactly what the school admin needs surfaced, not hidden.
  async getClassBatchReport(filters: {
    classId?: string;
    sectionId?: string;
    batchId?: string;
  }) {
    const grouped = await accountingPrisma.dharautiTransaction.groupBy({
      by: ["studentUserId"],
      _sum: { amount: true },
    });
    const balances = grouped
      .map((g: any) => ({
        studentUserId: g.studentUserId as string,
        balance: roundCurrency(g._sum.amount || 0),
      }))
      .filter((b: { balance: number }) => b.balance > 0);

    if (balances.length === 0) {
      return { groups: [], totalBalance: 0, totalStudents: 0 };
    }

    const studentIds = balances.map((b: { studentUserId: string }) => b.studentUserId);
    const [students, enrollments] = await Promise.all([
      accountingPrisma.user.findMany({
        where: { id: { in: studentIds } },
        select: { id: true, fullname: true },
      }),
      accountingPrisma.studentEnrollment.findMany({
        where: { studentUserId: { in: studentIds }, status: "CURRENT" },
      }),
    ]);
    const enrollmentByStudent = new Map(
      enrollments.map((e: any) => [e.studentUserId, e]),
    );

    const classIds = new Set<string>();
    const batchIds = new Set<string>();
    for (const e of enrollments as any[]) {
      if (e.classId) classIds.add(e.classId);
      if (e.sectionId) classIds.add(e.sectionId);
      if (e.batchId) batchIds.add(e.batchId);
    }
    const [classes, batches] = await Promise.all([
      classIds.size > 0
        ? accountingPrisma.class.findMany({
            where: { id: { in: Array.from(classIds) } },
            select: { id: true, name: true },
          })
        : [],
      batchIds.size > 0
        ? accountingPrisma.batch.findMany({
            where: { id: { in: Array.from(batchIds) } },
            select: { id: true, name: true },
          })
        : [],
    ]);
    const classNameById = new Map(classes.map((c: any) => [c.id, c.name]));
    const batchNameById = new Map(batches.map((b: any) => [b.id, b.name]));
    const studentById = new Map(students.map((s: any) => [s.id, s]));

    const groupKey = (e: any | undefined) =>
      e ? `${e.classId}|${e.sectionId || ""}|${e.batchId || ""}` : "unenrolled";

    const groupsMap = new Map<
      string,
      {
        classId: string | null;
        className: string | null;
        sectionId: string | null;
        sectionName: string | null;
        batchId: string | null;
        batchName: string | null;
        students: { studentUserId: string; fullname: string; balance: number }[];
        subtotal: number;
      }
    >();

    let totalBalance = 0;
    for (const { studentUserId, balance } of balances) {
      const enrollment = enrollmentByStudent.get(studentUserId) as any;
      if (filters.classId && enrollment?.classId !== filters.classId) continue;
      if (filters.sectionId && enrollment?.sectionId !== filters.sectionId) continue;
      if (filters.batchId && enrollment?.batchId !== filters.batchId) continue;

      const key = groupKey(enrollment);
      let group = groupsMap.get(key);
      if (!group) {
        group = {
          classId: enrollment?.classId || null,
          className: enrollment ? classNameById.get(enrollment.classId) || null : null,
          sectionId: enrollment?.sectionId || null,
          sectionName: enrollment?.sectionId
            ? classNameById.get(enrollment.sectionId) || null
            : null,
          batchId: enrollment?.batchId || null,
          batchName: enrollment?.batchId
            ? batchNameById.get(enrollment.batchId) || null
            : null,
          students: [],
          subtotal: 0,
        };
        groupsMap.set(key, group);
      }
      const student = studentById.get(studentUserId) as any;
      group.students.push({
        studentUserId,
        fullname: student?.fullname || "Unknown",
        balance,
      });
      group.subtotal = roundCurrency(group.subtotal + balance);
      totalBalance = roundCurrency(totalBalance + balance);
    }

    return {
      groups: Array.from(groupsMap.values()),
      totalBalance,
      totalStudents: balances.length,
    };
  }
}

export const dharautiService = new DharautiService();
