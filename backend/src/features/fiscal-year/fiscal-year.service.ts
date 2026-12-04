import { FiscalYearCreationDto, FiscalYearUpdateDto, fiscalYearIdParamSchema } from "./fiscal-year.dto";
import { FiscalYearRecord, fiscalYearRepository } from "./fiscal-year.repo";

export type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

// Unlike AcademicYear, a fiscal year never auto-transitions to "closed" just
// because its end date passed — closing is a deliberate platform-admin
// action (it locks postings), so the only automatic transition is
// upcoming -> active once its start date arrives.
const deriveStatus = (startDate: Date): "upcoming" | "active" => {
  return new Date() < startDate ? "upcoming" : "active";
};

class FiscalYearService {
  async createFiscalYear(data: FiscalYearCreationDto, createdById: string): Promise<FiscalYearRecord> {
    const existing = await fiscalYearRepository.findByTitle(data.title);
    if (existing) {
      throw createServiceError("A fiscal year with this title already exists", 409);
    }

    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);

    const overlapping = await fiscalYearRepository.findOverlappingByDates(startDate, endDate);
    if (overlapping) {
      throw createServiceError(
        `Date range overlaps with existing fiscal year "${overlapping.title}". Please choose non-overlapping dates.`,
        409,
      );
    }

    try {
      const created = await fiscalYearRepository.create({
        title: data.title,
        startDate,
        endDate,
        status: deriveStatus(startDate),
        isCurrent: data.isCurrent ?? false,
        createdBy: createdById,
      });

      // isCurrent was requested on create — route it through the same
      // transactional flip used by the dedicated endpoint, rather than
      // trusting the plain insert against a TOCTOU-racy check.
      if (data.isCurrent) {
        return (await fiscalYearRepository.setCurrent(created.id)) as FiscalYearRecord;
      }

      return created;
    } catch (error: any) {
      if (error?.code === "P2002") {
        throw createServiceError(
          "Another fiscal year is already set as current. Unset it first, or use set-current.",
          409,
        );
      }
      throw error;
    }
  }

  async updateFiscalYear(id: string, data: FiscalYearUpdateDto, updaterId: string): Promise<FiscalYearRecord> {
    const parsed = fiscalYearIdParamSchema.safeParse(id);
    if (!parsed.success) throw createServiceError("Invalid fiscal year ID format", 400);

    const existing = await fiscalYearRepository.findById(id);
    if (!existing) throw createServiceError("Fiscal year not found", 404);
    if (existing.status === "closed") {
      throw createServiceError("Cannot modify a closed fiscal year", 409);
    }

    if (data.title && data.title !== existing.title) {
      const dup = await fiscalYearRepository.findByTitle(data.title);
      if (dup) throw createServiceError("A fiscal year with this title already exists", 409);
    }

    const nextStart = data.startDate ? new Date(data.startDate) : existing.startDate;
    const nextEnd = data.endDate ? new Date(data.endDate) : existing.endDate;
    if (nextStart >= nextEnd) throw createServiceError("End date must be after start date", 409);

    const overlapping = await fiscalYearRepository.findOverlappingByDates(nextStart, nextEnd, id);
    if (overlapping) {
      throw createServiceError(`Date range overlaps with existing fiscal year "${overlapping.title}".`, 409);
    }

    return fiscalYearRepository.updateById(id, {
      ...(data.title ? { title: data.title } : {}),
      ...(data.startDate ? { startDate: nextStart, status: deriveStatus(nextStart) } : {}),
      ...(data.endDate ? { endDate: nextEnd } : {}),
      updatedBy: updaterId,
    });
  }

  async setCurrent(id: string): Promise<FiscalYearRecord> {
    const parsed = fiscalYearIdParamSchema.safeParse(id);
    if (!parsed.success) throw createServiceError("Invalid fiscal year ID format", 400);

    const existing = await fiscalYearRepository.findById(id);
    if (!existing) throw createServiceError("Fiscal year not found", 404);
    if (existing.status === "closed") {
      throw createServiceError("Cannot set a closed fiscal year as current", 409);
    }

    return (await fiscalYearRepository.setCurrent(id)) as FiscalYearRecord;
  }

  // Locks the fiscal year against further postings. Deliberately does NOT
  // touch isCurrent — closing the current year leaves the school with no
  // current fiscal year until a platform admin explicitly sets the next
  // one, which is the desired "nothing posts silently into the wrong
  // period" behavior.
  //
  // NOTE: balance carry-forward is a deliberately separate, manually
  // triggered step — see previewCarryForward/applyCarryForward in
  // accounting/fiscal-year-carry-forward.service.ts (wired through
  // platform-fiscal-year.controller.ts's carry-forward-preview/carry-forward
  // routes) — never automatic here.
  async close(id: string): Promise<FiscalYearRecord> {
    const parsed = fiscalYearIdParamSchema.safeParse(id);
    if (!parsed.success) throw createServiceError("Invalid fiscal year ID format", 400);

    const existing = await fiscalYearRepository.findById(id);
    if (!existing) throw createServiceError("Fiscal year not found", 404);
    if (existing.status === "closed") throw createServiceError("Fiscal year is already closed", 409);

    // A closed year must never remain "current" — every accounting write
    // path stamps fiscalYearId from whichever FiscalYear has isCurrent, so
    // leaving it set here would let new postings land silently in a locked
    // year. Clearing it (rather than auto-picking a successor) is
    // deliberate: the platform admin must explicitly set-current the next
    // year, and until they do, writes throw loudly instead of guessing.
    return fiscalYearRepository.updateById(id, {
      status: "closed",
      closedAt: new Date(),
      ...(existing.isCurrent ? { isCurrent: false } : {}),
    });
  }

  async getFiscalYears(): Promise<FiscalYearRecord[]> {
    return fiscalYearRepository.findMany();
  }

  async getCurrentFiscalYear(): Promise<FiscalYearRecord | null> {
    return fiscalYearRepository.findCurrent();
  }
}

export { createServiceError, deriveStatus };
export const fiscalYearService = new FiscalYearService();
