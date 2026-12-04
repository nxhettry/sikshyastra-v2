import { academicTermService } from "../academic-term/academic-term.service";
import { enrollmentRepository } from "../enrollment/enrollment.repo";
import { BatchPlacementRecord, placementRepository } from "./placement.repo";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

export type PlacementCell = {
  id: string;
  batchId: string;
  batchName: string;
  classId: string;
  className: string;
  levelNumber: number | null;
  status: BatchPlacementRecord["status"];
  studentCount: number;
  rolloverRunId: string | null;
};

export type TermGrid = {
  termId: string;
  termName: string;
  academicYearId: string;
  cells: PlacementCell[];
};

class PlacementService {
  /**
   * Every batch sitting somewhere in a term, with the level it sits at and
   * its head count — the one read the academics screens are built on. Batch,
   * class and count lookups are each done once for the whole term rather
   * than per cell.
   */
  async getTermGrid(termId: string): Promise<TermGrid> {
    const term = await academicTermService.getById(termId);
    const placements = await placementRepository.findByTerm(termId);

    if (placements.length === 0) {
      return { termId: term.id, termName: term.name, academicYearId: term.academicYearId, cells: [] };
    }

    const [batches, classes, counts] = await Promise.all([
      enrollmentRepository.findBatchesByIds([...new Set(placements.map((p) => p.batchId))]),
      enrollmentRepository.findClassesByIds([...new Set(placements.map((p) => p.classId))]),
      enrollmentRepository.countCurrentByPlacementIds(placements.map((p) => p.id)),
    ]);

    const batchById = new Map(batches.map((b: any) => [b.id, b]));
    const classById = new Map(classes.map((c: any) => [c.id, c]));

    const cells = placements.map((placement) => {
      const classRow = classById.get(placement.classId);
      return {
        id: placement.id,
        batchId: placement.batchId,
        batchName: batchById.get(placement.batchId)?.name ?? "Unknown batch",
        classId: placement.classId,
        className: classRow?.name ?? "Unknown level",
        levelNumber: classRow?.levelNumber ?? null,
        status: placement.status,
        studentCount: counts.get(placement.id) ?? 0,
        rolloverRunId: placement.rolloverRunId,
      };
    });

    cells.sort((a, b) => (a.levelNumber ?? 0) - (b.levelNumber ?? 0) || a.batchName.localeCompare(b.batchName));

    return { termId: term.id, termName: term.name, academicYearId: term.academicYearId, cells };
  }

  /** A single batch's path through time — one row per term it has sat in. */
  async getBatchTimeline(batchId: string) {
    const placements = await placementRepository.findByBatch(batchId);
    if (placements.length === 0) return [];

    const [classes, terms, counts] = await Promise.all([
      enrollmentRepository.findClassesByIds([...new Set(placements.map((p) => p.classId))]),
      Promise.all([...new Set(placements.map((p) => p.termId))].map((id) => academicTermService.getById(id))),
      enrollmentRepository.countCurrentByPlacementIds(placements.map((p) => p.id)),
    ]);

    const classById = new Map(classes.map((c: any) => [c.id, c]));
    const termById = new Map(terms.map((t) => [t.id, t]));

    return placements
      .map((placement) => {
        const term = termById.get(placement.termId);
        const classRow = classById.get(placement.classId);
        return {
          id: placement.id,
          termId: placement.termId,
          termName: term?.name ?? "Unknown term",
          termSequence: term?.sequence ?? 0,
          termStartDate: term?.startDate ?? null,
          academicYearId: term?.academicYearId ?? null,
          classId: placement.classId,
          className: classRow?.name ?? "Unknown level",
          levelNumber: classRow?.levelNumber ?? null,
          status: placement.status,
          studentCount: counts.get(placement.id) ?? 0,
        };
      })
      // Ordered by when the term ran, not its sequence: sequence only orders
      // terms within one year, and every annual year's single term is
      // sequence 1, so a multi-year timeline would come back arbitrary.
      .sort((a, b) => {
        const left = a.termStartDate ? new Date(a.termStartDate).getTime() : 0;
        const right = b.termStartDate ? new Date(b.termStartDate).getTime() : 0;
        return left - right || a.termSequence - b.termSequence;
      });
  }

  async setStatus(id: string, status: BatchPlacementRecord["status"]) {
    const existing = await placementRepository.findById(id);
    if (!existing) throw createServiceError("Placement not found", 404);
    return placementRepository.updateById(id, { status });
  }
}

export { createServiceError };
export const placementService = new PlacementService();
