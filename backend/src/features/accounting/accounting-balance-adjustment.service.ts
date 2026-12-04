import {
  accountingAdmissionRepo,
  accountingLedgerEntryRepo,
  accountingPaymentAllocationRepo,
  batchRepo,
  classRepo,
  userRepo,
} from "./accounting.repo";
import { BalanceAdjustmentScope } from "./accounting.dto";
import { OPENING_BALANCE_PERIOD, deriveLedgerBalance, roundCurrency } from "./ledger-balance";

// Outstanding balances by class, for download only. Balances follow from
// charges, discounts and payments; schools never set them by hand.

const formatStudentToken = (fullname: string, admissionNo: string) =>
  `${fullname} (${admissionNo})`;

const groupByAdmission = <T extends { admissionId: string }>(rows: T[]) => {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const list = map.get(row.admissionId);
    if (list) list.push(row);
    else map.set(row.admissionId, [row]);
  }
  return map;
};

class AccountingBalanceAdjustmentService {
  /** Active admissions of a class (and its sections), optionally narrowed. */
  private async buildScopeWhere(scope: BalanceAdjustmentScope) {
    const where: Record<string, unknown> = { status: "active", classId: scope.classId };
    const childSections = (await classRepo.findMany({
      where: { parentClass: scope.classId },
      select: { id: true },
    })) as { id: string }[];
    if (childSections.length > 0) {
      where.classId = { in: [scope.classId, ...childSections.map((s) => s.id)] };
    }
    if (scope.sectionId) where.sectionId = scope.sectionId;
    if (scope.batchId) where.batchId = scope.batchId;
    if (scope.academicYear) where.academicYear = scope.academicYear;
    return where;
  }

  /**
   * Each student in scope with the opening balance recorded at migration and
   * what they owe now (negative = advance credit). Fixed number of queries.
   */
  async previewBalanceAdjustmentScope(scope: BalanceAdjustmentScope) {
    const admissions = await accountingAdmissionRepo.findMany({
      where: await this.buildScopeWhere(scope),
      orderBy: [{ admissionNo: "asc" }],
    });
    if (admissions.length === 0) return { rows: [], total: 0 };

    const admissionIds = admissions.map((a: any) => a.id);
    const studentIds = [...new Set(admissions.map((a: any) => a.studentUserId))];
    const classIds = [...new Set(admissions.flatMap((a: any) => [a.classId, a.sectionId].filter(Boolean)))];
    const batchIds = [...new Set(admissions.map((a: any) => a.batchId).filter(Boolean))];

    const [students, classes, batches, entries, allocations] = await Promise.all([
      userRepo.findMany({ where: { id: { in: studentIds } }, select: { id: true, fullname: true } }),
      classIds.length > 0 ? classRepo.findMany({ where: { id: { in: classIds } } }) : Promise.resolve([]),
      batchIds.length > 0 ? batchRepo.findMany({ where: { id: { in: batchIds } } }) : Promise.resolve([]),
      accountingLedgerEntryRepo.findMany({
        where: { admissionId: { in: admissionIds } },
        select: { admissionId: true, entryType: true, amount: true, period: true, metadata: true },
      }),
      accountingPaymentAllocationRepo.findMany({
        where: { admissionId: { in: admissionIds } },
        select: { admissionId: true, period: true, amount: true },
      }),
    ]);

    const studentMap = new Map<string, any>(students.map((s: any) => [s.id, s]));
    const classMap = new Map<string, any>(classes.map((c: any) => [c.id, c]));
    const batchMap = new Map<string, any>(batches.map((b: any) => [b.id, b]));
    const entriesBy = groupByAdmission(entries as any[]);
    const allocationsBy = groupByAdmission(allocations as any[]);

    const rows = admissions.map((admission: any) => {
      const fullname = studentMap.get(admission.studentUserId)?.fullname || "Unknown";
      const balance = deriveLedgerBalance({
        entries: entriesBy.get(admission.id) ?? [],
        allocations: allocationsBy.get(admission.id) ?? [],
      });
      const opening = balance.bucketMap.get(OPENING_BALANCE_PERIOD);
      return {
        admissionId: admission.id,
        admissionNo: admission.admissionNo,
        studentId: admission.studentUserId,
        fullname,
        className: classMap.get(admission.classId)?.name || null,
        sectionName: admission.sectionId ? classMap.get(admission.sectionId)?.name || null : null,
        batchName: admission.batchId ? batchMap.get(admission.batchId)?.name || null : null,
        openingBalance: opening ? roundCurrency(opening.charges - opening.discounts) : 0,
        totalOutstanding: balance.currentBalance,
        studentToken: formatStudentToken(fullname, admission.admissionNo),
      };
    });

    return { rows, total: rows.length };
  }
}

export const accountingBalanceAdjustmentService = new AccountingBalanceAdjustmentService();
