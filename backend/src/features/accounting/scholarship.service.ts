import {
  accountingAdmissionRepo,
  accountingPrisma,
  scholarshipSchemeRepo,
  studentScholarshipRepo,
  studentProfileRepo,
} from "./accounting.repo";
import prisma from "../../lib/prisma";
import { ADMISSION_PERIOD, comparePeriods, roundCurrency } from "./ledger-balance";
import {
  awardCoversPeriod,
  computeScholarshipDiscounts,
  monthKeyOf,
  toCalcAward,
  type CalcChargeLine,
  type CalcResult,
  type ScholarshipDurationType,
} from "./scholarship-calculator";
import {
  commitAwardPlan,
  commitReversals,
  planAwardForStudent,
  planReversalForStudent,
  previewAward as previewAwardLedger,
} from "./scholarship-ledger.service";
import {
  lastDayOfSchoolMonth,
  periodEndMonthOf,
  schoolMonthKeyOf,
  startOfSchoolDay,
  startOfSchoolMonth,
} from "./school-time";
import {
  MONTHLY_CONFIG,
  billingStartMonth,
  cycleEndOf,
  cycleStartOf,
  endOfCycles,
  type CycleConfig,
} from "./billing-cycle";
import { cycleConfigForStudent, resolveCycleConfig, yearAdmissionFilter } from "./course-session.service";
import { isAutoBillingEnabled } from "./auto-billing";
import { installmentService } from "./installment.service";
import { feeHeadService } from "./fee-head.service";
import {
  CreateScholarshipSchemeInput,
  UpdateScholarshipSchemeInput,
  AwardScholarshipInput,
  RevokeScholarshipInput,
  UpdateAwardDatesInput,
  PreviewAdmissionScholarshipsInput,
  schemeRuleViolations,
  type ApplyFrom,
} from "./scholarship.dto";

const academicYearRepo = (prisma as any).academicYear;
const TX_OPTIONS = { timeout: 60000, maxWait: 10000 };

type ServiceError = Error & { statusCode?: number };

const err = (msg: string, statusCode: number): ServiceError => {
  const e = new Error(msg) as ServiceError;
  e.statusCode = statusCode;
  return e;
};

const EMPTY_RESULT: CalcResult = { lines: [], total: 0, oneTimeUsage: new Map() };

/**
 * Serialises every scholarship change for one student (award, revoke, date
 * edit, billing, admission) so overlap checks and one-time usage can't race.
 */
export const lockScholarshipHolder = (tx: any, studentProfileId: string) =>
  tx.$queryRaw`SELECT id FROM "StudentProfile" WHERE id = ${studentProfileId} FOR UPDATE`;

/**
 * Awards that may still discount a bill: active ones, plus windowed ones that
 * have since expired — they still cover the months inside their window, which
 * matters when an older month is billed late.
 */
export const BILLABLE_AWARD_FILTER = {
  OR: [
    { status: "ACTIVE" },
    { status: "EXPIRED", durationType: { not: "ONE_TIME" } },
  ],
};

export const getBillableAwards = (db: any, studentProfileId: string) =>
  db.studentScholarship.findMany({
    where: { studentId: studentProfileId, ...BILLABLE_AWARD_FILTER },
    include: { scheme: true },
    orderBy: { createdAt: "asc" },
  });

/** Stored status, with an elapsed window reported as EXPIRED before the sweep persists it. */
const effectiveStatus = (row: any): string =>
  row.status === "ACTIVE" &&
  row.durationType !== "ONE_TIME" &&
  row.validUntil &&
  new Date(row.validUntil) < startOfSchoolDay()
    ? "EXPIRED"
    : row.status;

/** Award windows always span whole billing cycles of the student's course. */
const cycleStartDate = (config: CycleConfig, date: Date) =>
  startOfSchoolMonth(cycleStartOf(config, schoolMonthKeyOf(date)));

const cycleEndDate = (config: CycleConfig, date: Date) =>
  lastDayOfSchoolMonth(cycleEndOf(config, schoolMonthKeyOf(date)));

const snapPeriod = (config: CycleConfig, period: string) =>
  period === ADMISSION_PERIOD ? period : cycleStartOf(config, period);

/** Whether already-billed periods get the discount, and which of them. */
const touchesBilled = (applyFrom: ApplyFrom) => applyFrom !== "NEXT_BILL";
const planOptionsOf = (applyFrom: ApplyFrom) => ({ unpaidOnly: applyFrom === "UNPAID_ONLY" });

/**
 * A year credit: the flat scholarship of a school without fee setup. It is a
 * one-time award that pays the outstanding balance and carried-forward arrears
 * first, then the admission bucket (where bulk charges land), limited to the
 * admissions of one academic year.
 */
const isYearCredit = (award: { durationType: string; academicYearId?: string | null }) =>
  award.durationType === "ONE_TIME" && Boolean(award.academicYearId);

const PENDING_YEAR_CREDIT_FILTER = {
  status: "ACTIVE",
  durationType: "ONE_TIME",
  academicYearId: { not: null },
  oneTimePeriod: ADMISSION_PERIOD,
};

/** The student's admissions in a year, by link or, for older rows, by title. */
const yearAdmissionIds = async (db: any, studentUserId: string, academicYearId: string) => {
  const year = await db.academicYear.findUnique({ where: { id: academicYearId }, select: { id: true, title: true } });
  if (!year) return [];
  const rows = await db.accountingAdmission.findMany({
    where: { studentUserId, ...yearAdmissionFilter(year) },
    select: { id: true },
  });
  return rows.map((r: any) => r.id as string);
};

const planOptionsFor = async (db: any, studentUserId: string, award: any, applyFrom: ApplyFrom) => ({
  ...planOptionsOf(applyFrom),
  ...(isYearCredit(award) && {
    admissionIds: await yearAdmissionIds(db, studentUserId, award.academicYearId),
    outstanding: true,
  }),
});

const sameInstant = (a: Date | null, b: Date | null) =>
  (a ? new Date(a).getTime() : null) === (b ? new Date(b).getTime() : null);

const changesDiscount = (existing: any, data: UpdateScholarshipSchemeInput) => {
  if (data.discountType !== undefined && data.discountType !== existing.discountType) return true;
  if (data.discountValue !== undefined && data.discountValue !== existing.discountValue) return true;
  if (data.targetHeads === undefined) return false;
  const before = new Set<string>(existing.targetHeads);
  const after = new Set(data.targetHeads);
  return before.size !== after.size || [...after].some((h) => !before.has(h));
};

class ScholarshipService {
  // ── Schemes ────────────────────────────────────────────────────────────────

  async listSchemes(activeOnly = false) {
    const where = activeOnly ? { isActive: true } : {};
    const schemes = await scholarshipSchemeRepo.findMany({
      where,
      include: { _count: { select: { awardedStudents: true } } },
      orderBy: [{ name: "asc" }],
    });
    return schemes.map((s: any) => this.formatScheme(s));
  }

  async createScheme(data: CreateScholarshipSchemeInput, actorId: string) {
    await feeHeadService.assertKeys(data.targetHeads);
    const autoBilling = await isAutoBillingEnabled();
    if (!autoBilling && data.discountType !== "FLAT_AMOUNT") {
      throw err("With fee setup off, scholarships must be a flat amount", 422);
    }
    const scheme = await scholarshipSchemeRepo.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        discountType: data.discountType,
        discountValue: data.discountValue,
        targetHeads: data.targetHeads,
        defaultDuration: autoBilling ? data.defaultDuration : "ONE_TIME",
        isActive: data.isActive ?? true,
        createdBy: actorId,
      },
    });
    return this.formatScheme(scheme);
  }

  async updateScheme(
    schemeId: string,
    data: UpdateScholarshipSchemeInput,
    actorId: string
  ) {
    const existing = await scholarshipSchemeRepo.findUnique({ where: { id: schemeId } });
    if (!existing) throw err("Scholarship scheme not found", 404);

    const [violation] = schemeRuleViolations({
      discountType: data.discountType ?? existing.discountType,
      discountValue: data.discountValue ?? existing.discountValue,
      targetHeads: data.targetHeads ?? existing.targetHeads,
      defaultDuration: data.defaultDuration ?? existing.defaultDuration,
    });
    if (violation) throw err(violation.message, 422);
    if (data.discountType === "PERCENTAGE" && !(await isAutoBillingEnabled())) {
      throw err("With fee setup off, scholarships must be a flat amount", 422);
    }
    if (data.targetHeads) await feeHeadService.assertKeys(data.targetHeads, existing.targetHeads);

    if (changesDiscount(existing, data)) {
      const awardCount = await studentScholarshipRepo.count({ where: { schemeId } });
      if (awardCount > 0) {
        throw err(
          `This scheme has been awarded ${awardCount} time(s), so its discount type, value and fee heads are locked. Create a new scheme and deactivate this one.`,
          409,
        );
      }
    }

    const updated = await scholarshipSchemeRepo.update({
      where: { id: schemeId },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.discountType !== undefined && { discountType: data.discountType }),
        ...(data.discountValue !== undefined && { discountValue: data.discountValue }),
        ...(data.targetHeads !== undefined && { targetHeads: data.targetHeads }),
        ...(data.defaultDuration !== undefined && { defaultDuration: data.defaultDuration }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        updatedBy: actorId,
      },
      include: { _count: { select: { awardedStudents: true } } },
    });
    return this.formatScheme(updated);
  }

  async deleteScheme(schemeId: string) {
    const existing = await scholarshipSchemeRepo.findUnique({ where: { id: schemeId } });
    if (!existing) throw err("Scholarship scheme not found", 404);

    const inUse = await studentScholarshipRepo.count({ where: { schemeId } });
    if (inUse > 0) {
      throw err(
        "Cannot delete a scheme that has been awarded to students. Deactivate it instead.",
        409
      );
    }

    await scholarshipSchemeRepo.delete({ where: { id: schemeId } });
    return { deleted: true };
  }

  // ── Student scholarships ───────────────────────────────────────────────────

  async listStudentScholarships(studentUserId: string) {
    const profile = await this.requireProfile(studentUserId);
    const rows = await studentScholarshipRepo.findMany({
      where: { studentId: profile.id },
      include: { scheme: true },
      orderBy: [{ createdAt: "desc" }],
    });
    return rows.map((r: any) => this.formatStudentScholarship(r));
  }

  private async requireProfile(studentUserId: string) {
    const profile = await studentProfileRepo.findUnique({
      where: { userId: studentUserId },
      select: { id: true },
    });
    if (!profile) throw err("Student profile not found", 404);
    return profile as { id: string };
  }

  /** Call after lockScholarshipHolder so the status can't change underneath. */
  private async requireActiveAward(
    tx: any,
    profileId: string,
    scholarshipId: string,
    options: { allowUsedYearCredit?: boolean } = {},
  ) {
    const existing = await tx.studentScholarship.findUnique({
      where: { id: scholarshipId },
      include: { scheme: true },
    });
    if (!existing || existing.studentId !== profileId) {
      throw err("Scholarship not found for this student", 404);
    }
    const usedYearCredit =
      options.allowUsedYearCredit && existing.status === "CONSUMED" && isYearCredit(existing);
    if (effectiveStatus(existing) !== "ACTIVE" && !usedYearCredit) {
      throw err("Scholarship is already revoked, consumed or expired", 422);
    }
    return existing;
  }

  /** The window and apply rule of a new award; a year credit when fee setup is off. */
  private async prepareAward(studentUserId: string, data: AwardScholarshipInput, scheme: any) {
    if (await isAutoBillingEnabled()) {
      return { window: await this.resolveAward(studentUserId, data, scheme), applyFrom: data.applyFrom };
    }
    return { window: await this.resolveYearCredit(studentUserId, data, scheme), applyFrom: "UNPAID_ONLY" as const };
  }

  private async resolveYearCredit(studentUserId: string, data: AwardScholarshipInput, scheme: any) {
    if (scheme.discountType !== "FLAT_AMOUNT") {
      throw err("With fee setup off, scholarships must be a flat amount", 422);
    }
    const admission = data.academicYearId
      ? null
      : await accountingAdmissionRepo.findFirst({
          where: { studentUserId, status: "active" },
          orderBy: { admissionDate: "desc" },
        });
    // Promoted admissions carry only the year's title.
    const yearId = data.academicYearId ?? admission?.academicYearId;
    const year = yearId
      ? await academicYearRepo.findUnique({ where: { id: yearId } })
      : admission?.academicYear
        ? await academicYearRepo.findFirst({ where: { title: admission.academicYear } })
        : null;
    if (!year) throw err(yearId ? "Academic year not found" : "Select an academic year", yearId ? 404 : 422);
    return {
      durationType: "ONE_TIME" as ScholarshipDurationType,
      academicYearId: year.id as string,
      termId: null as string | null,
      oneTimePeriod: ADMISSION_PERIOD as string | null,
      validFrom: startOfSchoolDay(),
      validUntil: null as Date | null,
    };
  }

  /** Turns the requested duration into a validFrom / validUntil on cycle boundaries. */
  private async resolveAward(studentUserId: string, data: AwardScholarshipInput, scheme: any) {
    const durationType: ScholarshipDurationType = data.durationType ?? scheme.defaultDuration;
    if (durationType === "ONE_TIME" && scheme.discountType !== "FLAT_AMOUNT") {
      throw err("One-time scholarships must use a flat amount scheme", 422);
    }

    const admission = await accountingAdmissionRepo.findFirst({
      where: { studentUserId, status: "active" },
      orderBy: { admissionDate: "desc" },
    });
    const config = admission
      ? await resolveCycleConfig(accountingPrisma, admission)
      : MONTHLY_CONFIG;
    const now = new Date();
    const base = {
      durationType,
      academicYearId: null as string | null,
      termId: null as string | null,
      oneTimePeriod: null as string | null,
      validFrom: cycleStartDate(config, now),
      validUntil: null as Date | null,
    };

    switch (durationType) {
      case "FULL_PROGRAM": {
        const from = data.validFrom
          ? new Date(data.validFrom)
          : touchesBilled(data.applyFrom) && admission
            ? startOfSchoolMonth(billingStartMonth(config, schoolMonthKeyOf(new Date(admission.admissionDate))))
            : now;
        return {
          ...base,
          validFrom: cycleStartDate(config, from),
          validUntil: data.validUntil ? cycleEndDate(config, new Date(data.validUntil)) : null,
        };
      }
      case "ACADEMIC_YEAR": {
        const yearId = data.academicYearId ?? admission?.academicYearId;
        if (!yearId) throw err("Select an academic year", 422);
        const year = await academicYearRepo.findUnique({ where: { id: yearId } });
        if (!year) throw err("Academic year not found", 404);
        return {
          ...base,
          academicYearId: yearId,
          validFrom: cycleStartDate(config, new Date(year.englishStartDate)),
          validUntil: lastDayOfSchoolMonth(cycleEndOf(config, periodEndMonthOf(year.englishEndDate))),
        };
      }
      case "BILLING_CYCLES": {
        const start = cycleStartOf(config, data.cycleStart ?? schoolMonthKeyOf(now));
        const end = endOfCycles(config, start, data.cycleCount ?? 1);
        return {
          ...base,
          academicYearId: admission?.academicYearId ?? null,
          validFrom: startOfSchoolMonth(start),
          validUntil: lastDayOfSchoolMonth(end),
        };
      }
      case "ONE_TIME":
        return {
          ...base,
          oneTimePeriod: data.oneTimePeriod ? snapPeriod(config, data.oneTimePeriod) : null,
        };
      default:
        throw err("Term and custom-date periods are replaced by billing cycles", 422);
    }
  }

  private assertWindow(window: { validFrom: Date; validUntil: Date | null }) {
    if (window.validUntil && window.validUntil < window.validFrom) {
      throw err("End date cannot be before the start date", 422);
    }
  }

  private async assertNoOverlap(
    db: any,
    profileId: string,
    schemeId: string,
    window: { durationType: string; validFrom: Date; validUntil: Date | null },
    excludeId?: string,
  ) {
    if (window.durationType === "ONE_TIME") return;
    const others = await db.studentScholarship.findMany({
      where: {
        studentId: profileId,
        schemeId,
        status: { in: ["ACTIVE", "EXPIRED"] },
        durationType: { not: "ONE_TIME" },
        ...(excludeId && { id: { not: excludeId } }),
      },
    });
    const overlaps = others.some(
      (o: any) =>
        (!o.validUntil || o.validUntil >= window.validFrom) &&
        (!window.validUntil || window.validUntil >= o.validFrom),
    );
    if (overlaps) {
      throw err("Student already holds this scholarship for an overlapping period", 409);
    }
  }

  async previewAward(studentUserId: string, data: AwardScholarshipInput) {
    const profile = await this.requireProfile(studentUserId);
    const scheme = await scholarshipSchemeRepo.findUnique({ where: { id: data.schemeId } });
    if (!scheme) throw err("Scholarship scheme not found", 404);

    const { window, applyFrom } = await this.prepareAward(studentUserId, data, scheme);
    this.assertWindow(window);
    await this.assertNoOverlap(accountingPrisma, profile.id, scheme.id, window);

    const draft = toCalcAward({ id: "preview", ...window, appliedAmount: 0, scheme });
    const retro = touchesBilled(applyFrom)
      ? await previewAwardLedger(
          accountingPrisma,
          studentUserId,
          draft,
          await planOptionsFor(accountingPrisma, studentUserId, window, applyFrom),
        )
      : { items: [], total: 0, released: 0 };

    return {
      durationType: window.durationType,
      validFrom: window.validFrom,
      validUntil: window.validUntil,
      oneTimePeriod: window.oneTimePeriod,
      academicYearId: window.academicYearId,
      applyFrom,
      yearCredit: isYearCredit(window)
        ? { amount: scheme.discountValue, pending: roundCurrency(Math.max(0, scheme.discountValue - retro.total)) }
        : null,
      retroactive: {
        total: retro.total,
        creditNoteAmount: retro.released,
        periods: retro.items.map((i) => ({ period: i.period, amount: i.total, released: i.released })),
      },
    };
  }

  async awardScholarship(studentUserId: string, data: AwardScholarshipInput, actorId: string) {
    const profile = await this.requireProfile(studentUserId);
    const scheme = await scholarshipSchemeRepo.findUnique({ where: { id: data.schemeId } });
    if (!scheme) throw err("Scholarship scheme not found", 404);
    if (!scheme.isActive) throw err("Scholarship scheme is inactive", 422);

    const { window, applyFrom } = await this.prepareAward(studentUserId, data, scheme);
    this.assertWindow(window);

    return accountingPrisma.$transaction(
      async (tx: any) => {
        await lockScholarshipHolder(tx, profile.id);
        await this.assertNoOverlap(tx, profile.id, scheme.id, window);

        const created = await tx.studentScholarship.create({
          data: {
            studentId: profile.id,
            schemeId: scheme.id,
            ...window,
            applyFrom,
            approvedBy: actorId,
            remarks: data.remarks ?? null,
          },
          include: { scheme: true },
        });

        let applied = 0;
        if (touchesBilled(applyFrom)) {
          applied = await this.applyAndTrack(tx, studentUserId, created, actorId, applyFrom);
        }
        await installmentService.rebuildForStudent(tx, studentUserId);
        const fresh = await tx.studentScholarship.findUnique({
          where: { id: created.id },
          include: { scheme: true },
        });
        return { ...this.formatStudentScholarship(fresh), retroactiveApplied: applied };
      },
      TX_OPTIONS,
    );
  }

  /** Plans + posts discounts on billed periods for an award and updates one-time usage. */
  private async applyAndTrack(
    tx: any,
    studentUserId: string,
    award: any,
    actorId: string,
    applyFrom: ApplyFrom,
  ) {
    const calc = toCalcAward(award);
    const items = await planAwardForStudent(
      tx,
      studentUserId,
      calc,
      await planOptionsFor(tx, studentUserId, award, applyFrom),
    );
    const total = await commitAwardPlan(tx, {
      awardId: award.id,
      items,
      actorId,
      noteReason: `Scholarship: ${award.scheme.name}`,
    });
    if (award.durationType === "ONE_TIME" && total > 0) {
      await this.recordOneTimeUsage(tx, award.id, total);
    }
    return total;
  }

  /** Adds consumed one-time amount; flips the award to CONSUMED when used up. */
  async recordOneTimeUsage(tx: any, awardId: string, amount: number) {
    const row = await tx.studentScholarship.findUnique({
      where: { id: awardId },
      include: { scheme: true },
    });
    if (!row) return;
    const applied = roundCurrency(row.appliedAmount + amount);
    const done = row.scheme.discountValue - applied <= 0;
    await tx.studentScholarship.update({
      where: { id: awardId },
      data: {
        appliedAmount: applied,
        ...(done && { status: "CONSUMED", consumedAt: new Date() }),
      },
    });
  }

  async updateAwardDates(
    studentUserId: string,
    scholarshipId: string,
    data: UpdateAwardDatesInput,
    actorId: string,
  ) {
    const profile = await this.requireProfile(studentUserId);

    return accountingPrisma.$transaction(
      async (tx: any) => {
        await lockScholarshipHolder(tx, profile.id);
        const existing = await this.requireActiveAward(tx, profile.id, scholarshipId);
        if (existing.durationType === "ONE_TIME") {
          throw err("One-time scholarships have no date window", 422);
        }

        const config = await cycleConfigForStudent(studentUserId);
        const validFrom = data.validFrom
          ? cycleStartDate(config, new Date(data.validFrom))
          : existing.validFrom;
        const validUntil =
          data.validUntil === undefined
            ? existing.validUntil
            : data.validUntil
              ? cycleEndDate(config, new Date(data.validUntil))
              : null;
        this.assertWindow({ validFrom, validUntil });
        const windowChanged =
          !sameInstant(validFrom, existing.validFrom) ||
          !sameInstant(validUntil, existing.validUntil);

        await this.assertNoOverlap(
          tx,
          profile.id,
          existing.schemeId,
          { durationType: existing.durationType, validFrom, validUntil },
          existing.id,
        );
        // The year link is kept for reference; the duration only becomes a
        // cycle range when the window no longer matches it.
        const updated = await tx.studentScholarship.update({
          where: { id: scholarshipId },
          data: { validFrom, validUntil, ...(windowChanged && { durationType: "BILLING_CYCLES" }) },
          include: { scheme: true },
        });
        const calc = toCalcAward(updated);

        const reversals = await planReversalForStudent(
          tx,
          studentUserId,
          scholarshipId,
          (period, coverage) => !awardCoversPeriod(calc, period, coverage.from, coverage.to),
        );
        await commitReversals(tx, {
          awardId: scholarshipId,
          items: reversals,
          actorId,
          reason: "scholarship dates changed",
        });
        if (touchesBilled(data.applyFrom)) {
          await this.applyAndTrack(tx, studentUserId, updated, actorId, data.applyFrom);
        }
        await installmentService.rebuildForStudent(tx, studentUserId);
        return this.formatStudentScholarship(updated);
      },
      TX_OPTIONS,
    );
  }

  async revokeScholarship(
    studentUserId: string,
    scholarshipId: string,
    data: RevokeScholarshipInput,
    actorId: string,
  ) {
    const profile = await this.requireProfile(studentUserId);

    return accountingPrisma.$transaction(
      async (tx: any) => {
        await lockScholarshipHolder(tx, profile.id);
        await this.requireActiveAward(tx, profile.id, scholarshipId, { allowUsedYearCredit: true });
        if (data.reverseBilledFrom) {
          // A mid-cycle month reverses its whole (already billed) cycle.
          const from = snapPeriod(await cycleConfigForStudent(studentUserId), data.reverseBilledFrom);
          const items = await planReversalForStudent(
            tx,
            studentUserId,
            scholarshipId,
            (period) => comparePeriods(period, from) >= 0,
          );
          await commitReversals(tx, {
            awardId: scholarshipId,
            items,
            actorId,
            reason: data.revokeReason || "scholarship revoked",
          });
        }
        const updated = await tx.studentScholarship.update({
          where: { id: scholarshipId },
          data: {
            status: "REVOKED",
            revokedAt: new Date(),
            revokedBy: actorId,
            revokeReason: data.revokeReason ?? null,
          },
          include: { scheme: true },
        });
        await installmentService.rebuildForStudent(tx, studentUserId);
        return this.formatStudentScholarship(updated);
      },
      TX_OPTIONS,
    );
  }

  /** Persists EXPIRED for windowed awards whose last day has passed. */
  async expireElapsed(studentProfileId?: string) {
    await studentScholarshipRepo.updateMany({
      where: {
        status: "ACTIVE",
        durationType: { not: "ONE_TIME" },
        validUntil: { lt: startOfSchoolDay() },
        ...(studentProfileId && { studentId: studentProfileId }),
      },
      data: { status: "EXPIRED" },
    });
  }

  /**
   * Expires every active award of a student (graduation / leaving). Open or
   * future-ending windows are closed now, so billing never treats them as
   * covering months after the student left.
   */
  async expireAllForStudent(db: any, studentProfileId: string) {
    const now = new Date();
    await db.studentScholarship.updateMany({
      where: {
        studentId: studentProfileId,
        status: "ACTIVE",
        durationType: { not: "ONE_TIME" },
        OR: [{ validUntil: null }, { validUntil: { gt: now } }],
      },
      data: { validUntil: now },
    });
    await db.studentScholarship.updateMany({
      where: { studentId: studentProfileId, status: "ACTIVE" },
      data: { status: "EXPIRED" },
    });
  }

  /**
   * Applies the year credits still waiting on each student to their unpaid
   * charges in that year; run after bulk charges post. Returns the total applied.
   */
  async applyPendingYearCredits(studentUserIds: string[], actorId: string) {
    let total = 0;
    for (const studentUserId of new Set(studentUserIds)) {
      const profile = await studentProfileRepo.findUnique({ where: { userId: studentUserId }, select: { id: true } });
      if (!profile) continue;
      const waiting = await studentScholarshipRepo.count({
        where: { studentId: profile.id, ...PENDING_YEAR_CREDIT_FILTER },
      });
      if (waiting === 0) continue;

      total += await accountingPrisma.$transaction(
        async (tx: any) => {
          await lockScholarshipHolder(tx, profile.id);
          const credits = await tx.studentScholarship.findMany({
            where: { studentId: profile.id, ...PENDING_YEAR_CREDIT_FILTER },
            include: { scheme: true },
            orderBy: { createdAt: "asc" },
          });
          let applied = 0;
          for (const credit of credits) {
            applied += await this.applyAndTrack(tx, studentUserId, credit, actorId, "UNPAID_ONLY");
          }
          return applied;
        },
        TX_OPTIONS,
      );
    }
    return roundCurrency(total);
  }

  /** Drops year credits that belong to a different academic year than `yearTitle`. */
  private async awardsForYear(db: any, awards: any[], yearTitle?: string) {
    const yearIds = [...new Set(awards.filter(isYearCredit).map((a) => a.academicYearId as string))];
    if (yearIds.length === 0) return awards;
    const years = await db.academicYear.findMany({ where: { id: { in: yearIds } }, select: { id: true, title: true } });
    const titleOf = new Map<string, string>(years.map((y: any) => [y.id, y.title]));
    return awards.filter(
      (a) => !isYearCredit(a) || (yearTitle !== undefined && titleOf.get(a.academicYearId) === yearTitle),
    );
  }

  // ── Admission ──────────────────────────────────────────────────────────────

  /**
   * Scholarship discount lines a new admission's one-time bucket attracts,
   * after any manual discounts. Shared by the wizard preview and
   * createAdmission so both always agree.
   */
  async computeAdmissionDiscounts(
    db: any,
    params: {
      studentUserId: string;
      admissionDate: Date;
      charges: CalcChargeLine[];
      manualDiscounts: { headKey: string; amount: number }[];
      /** Title of the admission's academic year; year credits of other years are left out. */
      academicYear?: string;
      lock?: boolean;
    },
  ): Promise<CalcResult> {
    const profile = await db.studentProfile.findUnique({
      where: { userId: params.studentUserId },
      select: { id: true },
    });
    if (!profile) return EMPTY_RESULT;
    if (params.lock) await lockScholarshipHolder(db, profile.id);

    const awards = await this.awardsForYear(db, await getBillableAwards(db, profile.id), params.academicYear);
    if (awards.length === 0) return EMPTY_RESULT;

    const manualByHead = new Map<string, number>();
    for (const d of params.manualDiscounts) {
      manualByHead.set(d.headKey, roundCurrency((manualByHead.get(d.headKey) ?? 0) + d.amount));
    }
    return computeScholarshipDiscounts({
      chargeLines: params.charges.filter((c) => c.amount > 0),
      awards: awards.map(toCalcAward),
      period: ADMISSION_PERIOD,
      coverageMonth: monthKeyOf(params.admissionDate),
      existingDiscountByHead: manualByHead,
    });
  }

  async previewAdmissionDiscounts(studentUserId: string, input: PreviewAdmissionScholarshipsInput) {
    const result = await this.computeAdmissionDiscounts(accountingPrisma, {
      studentUserId,
      admissionDate: input.admissionDate ? new Date(input.admissionDate) : new Date(),
      charges: input.charges,
      manualDiscounts: input.discounts,
      academicYear: input.academicYear,
    });
    return result.lines.map((l) => ({ headKey: l.headKey, label: l.label, amount: l.amount }));
  }

  // ── Formatters ─────────────────────────────────────────────────────────────

  private formatScheme(s: any) {
    return {
      id: s.id,
      name: s.name,
      description: s.description,
      discountType: s.discountType,
      discountValue: s.discountValue,
      targetHeads: s.targetHeads,
      defaultDuration: s.defaultDuration,
      isActive: s.isActive,
      awardCount: s._count?.awardedStudents ?? 0,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    };
  }

  private formatStudentScholarship(r: any) {
    return {
      id: r.id,
      studentId: r.studentId,
      schemeId: r.schemeId,
      scheme: r.scheme ? this.formatScheme(r.scheme) : undefined,
      validFrom: r.validFrom,
      validUntil: r.validUntil,
      durationType: r.durationType,
      academicYearId: r.academicYearId,
      termId: r.termId,
      applyFrom: r.applyFrom,
      oneTimePeriod: r.oneTimePeriod,
      appliedAmount: r.appliedAmount,
      consumedAt: r.consumedAt,
      status: effectiveStatus(r),
      approvedBy: r.approvedBy,
      remarks: r.remarks,
      revokedAt: r.revokedAt,
      revokedBy: r.revokedBy,
      revokeReason: r.revokeReason,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }
}

export const scholarshipService = new ScholarshipService();
export type { ServiceError };
