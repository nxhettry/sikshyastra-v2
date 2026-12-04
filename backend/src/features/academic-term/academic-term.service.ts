import {
  academicTermRepository,
  AcademicTermCreateInput,
  AcademicTermRecord,
  TermType,
} from "./academic-term.repo";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const PERIODS_BY_TYPE: Record<TermType, number> = {
  FULL_YEAR: 1,
  SEMESTER: 2,
  TRIMESTER: 3,
};

const NAME_BY_TYPE: Record<TermType, (seq: number) => string> = {
  FULL_YEAR: () => "Full Year",
  SEMESTER: (seq) => `Semester ${seq}`,
  TRIMESTER: (seq) => `Trimester ${seq}`,
};

/**
 * Splits [start, end] into `count` consecutive, non-overlapping spans. The
 * last span always ends exactly on `end` so rounding never leaves a gap or
 * pushes a term past the academic year it belongs to.
 */
function splitSpan(start: Date, end: Date, count: number): Array<{ startDate: Date; endDate: Date }> {
  if (count <= 1) return [{ startDate: start, endDate: end }];

  const totalMs = end.getTime() - start.getTime();
  const step = Math.floor(totalMs / count);

  return Array.from({ length: count }, (_, i) => {
    const spanStart = i === 0 ? start : new Date(start.getTime() + step * i + 1);
    const spanEnd = i === count - 1 ? end : new Date(start.getTime() + step * (i + 1));
    return { startDate: spanStart, endDate: spanEnd };
  });
}

class AcademicTermService {
  /**
   * Idempotently guarantees an academic year has its terms. Called whenever a
   * year is created and as a repair step, so no code path downstream ever has
   * to handle a year with zero terms — the case that would force `termId` to
   * be nullable and reintroduce the free-text-label problem.
   */
  async ensureTermsForYear(
    academicYearId: string,
    span: { startDate: Date; endDate: Date },
    termType: TermType = "FULL_YEAR",
    actorId?: string,
  ): Promise<AcademicTermRecord[]> {
    const existing = await academicTermRepository.findByYear(academicYearId);
    if (existing.length > 0) return existing;

    const count = PERIODS_BY_TYPE[termType];
    const spans = splitSpan(span.startDate, span.endDate, count);

    const inputs: AcademicTermCreateInput[] = spans.map((s, i) => ({
      academicYearId,
      name: NAME_BY_TYPE[termType](i + 1),
      sequence: i + 1,
      termType,
      startDate: s.startDate,
      endDate: s.endDate,
      status: "planned",
      createdBy: actorId ?? null,
    }));

    await academicTermRepository.createMany(inputs);
    return academicTermRepository.findByYear(academicYearId);
  }

  async listByYear(academicYearId: string) {
    return academicTermRepository.findByYear(academicYearId);
  }

  async getById(id: string) {
    const term = await academicTermRepository.findById(id);
    if (!term) throw createServiceError("Academic term not found", 404);
    return term;
  }

  /**
   * The term a rollover or admission should default to for a given year:
   * the active one, else the first planned one, else the first by sequence.
   */
  async resolveDefaultTerm(academicYearId: string): Promise<AcademicTermRecord> {
    const terms = await academicTermRepository.findByYear(academicYearId);
    if (terms.length === 0) {
      throw createServiceError(
        "Academic year has no terms configured. Create the year through the academic-year service so its terms are generated.",
        409,
        { academicYearId },
      );
    }
    return terms.find((t) => t.status === "active") ?? terms.find((t) => t.status === "planned") ?? terms[0];
  }

  async setStatus(id: string, status: AcademicTermRecord["status"], actorId: string) {
    await this.getById(id);
    return academicTermRepository.updateById(id, { status, updatedBy: actorId });
  }
}

export { createServiceError };
export const academicTermService = new AcademicTermService();
