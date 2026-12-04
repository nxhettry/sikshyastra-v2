import prisma from "../../lib/prisma";
import {
  computeMissingHierarchyDiff,
  loadHierarchyLookupContext,
  type HierarchyLookupRow,
  type MissingHierarchyDiff,
} from "../../lib/student-bulk-shared";
import { academicYearService } from "../academic-year/academic-year.service";
import { batchService } from "../batch/batch.service";
import { classService } from "../class/class.service";
import type { CreateClassDto } from "../class/class.dto";
import { courseRepository } from "../course/course.repo";
import { ResolveMissingHierarchyInput } from "./academic-hierarchy.dto";

export type ServiceError = Error & { statusCode?: number; details?: unknown };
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

interface ResolveOutcome {
  item: unknown;
  status: "created" | "already_exists" | "failed";
  error?: string;
}

// academicYearService/classService reuse statusCode 409 for several distinct
// failures (duplicate name, overlapping dates, missing parent, "section of a
// section", ...) — only the literal "already exists" wording actually means
// "this row is a harmless duplicate, safe to look up by name." Treating every
// 409 as already_exists silently swallows the other cases (e.g. an
// overlapping-date rejection), leaving the year/class never created while
// every batch/class/section that depends on it then fails with a confusing
// "could not be resolved" instead of the real reason.
const isDuplicateConflict = (message: string) => message.includes("already exists");

class AcademicHierarchyService {
  /** Read-only — safe to call as often as the frontend wants (e.g. on every re-upload). */
  async diffMissingHierarchy(rows: HierarchyLookupRow[]): Promise<MissingHierarchyDiff> {
    const ctx = await loadHierarchyLookupContext(prisma);
    return computeMissingHierarchyDiff(ctx, rows);
  }

  /**
   * Creates the missing AcademicYear/Batch/Class/Section rows a bulk-upload
   * confirmed, in dependency order (year -> batch -> class -> section),
   * sequentially — each existing service call already does its own
   * TOCTOU-sensitive pre-checks (duplicate title, overlapping dates, name
   * conflicts), and running them concurrently against each other for the
   * same tenant was never a scenario those checks were designed for.
   *
   * No wrapping transaction: each sub-call commits its own state safely on
   * its own, and a half-created hierarchy is harmless — the next
   * diffMissingHierarchy call simply reports whatever's still missing.
   */
  async resolveMissingHierarchy(input: ResolveMissingHierarchyInput, actorId: string) {
    const academicYears: ResolveOutcome[] = [];
    const batches: ResolveOutcome[] = [];
    const classes: ResolveOutcome[] = [];
    const sections: ResolveOutcome[] = [];

    // title -> id / name -> id, seeded from freshly-created rows and topped
    // up with a lookup when the referenced parent already existed.
    const yearIdByTitle = new Map<string, string>();
    const batchIdByKey = new Map<string, string>();
    const classIdByKey = new Map<string, string>();

    for (const year of input.academicYears) {
      try {
        const created = await academicYearService.createAcademicYear(
          {
            title: year.title,
            englishStartDate: year.englishStartDate,
            englishEndDate: year.englishEndDate,
            nepaliStartDate: year.nepaliStartDate,
            nepaliEndDate: year.nepaliEndDate,
            // Bulk hierarchy import has no term-structure input; an annual
            // year is the safe default and matches what this created before.
            termType: "FULL_YEAR",
            isDefault: false,
          },
          actorId,
        );
        yearIdByTitle.set(year.title, created.id);
        academicYears.push({ item: year, status: "created" });
      } catch (error) {
        const serviceError = error as ServiceError;
        const duplicate = serviceError.statusCode === 409 && isDuplicateConflict(serviceError.message);
        academicYears.push({
          item: year,
          status: duplicate ? "already_exists" : "failed",
          error: serviceError.message,
        });
      }
    }

    const resolveAcademicYearId = async (title: string): Promise<string | null> => {
      const cached = yearIdByTitle.get(title);
      if (cached) return cached;
      const found = await prisma.academicYear.findFirst({ where: { title }, select: { id: true } });
      if (found) yearIdByTitle.set(title, found.id);
      return found?.id ?? null;
    };

    // Bulk hierarchy resolution (spreadsheet import) has no concept of which
    // Course a batch belongs to — it always uses the school's default
    // Course, resolved once and cached, same as academicYearId above.
    let defaultCourseId: string | null | undefined;
    const resolveDefaultCourseId = async (): Promise<string | null> => {
      if (defaultCourseId !== undefined) return defaultCourseId;
      const course = await courseRepository.findDefault();
      defaultCourseId = course?.id ?? null;
      return defaultCourseId;
    };

    for (const batch of input.batches) {
      const academicYearId = await resolveAcademicYearId(batch.academicYearTitle);
      if (!academicYearId) {
        batches.push({
          item: batch,
          status: "failed",
          error: `Academic year "${batch.academicYearTitle}" could not be resolved`,
        });
        continue;
      }
      const courseId = await resolveDefaultCourseId();
      if (!courseId) {
        batches.push({
          item: batch,
          status: "failed",
          error: "No default course is configured for this school — set one up first",
        });
        continue;
      }
      try {
        const created = await batchService.createBatch(
          { name: batch.name, courseId, academicYearId, academicYear: batch.academicYearTitle, isActive: true },
          actorId,
        );
        batchIdByKey.set(`${batch.academicYearTitle}::${batch.name}`, created.id);
        batches.push({ item: batch, status: "created" });
      } catch (error) {
        const serviceError = error as ServiceError;
        const duplicate = serviceError.statusCode === 409 && isDuplicateConflict(serviceError.message);
        batches.push({
          item: batch,
          status: duplicate ? "already_exists" : "failed",
          error: serviceError.message,
        });
      }
    }

    const resolveBatchId = async (
      academicYearTitle: string,
      batchName: string,
    ): Promise<string | null> => {
      const key = `${academicYearTitle}::${batchName}`;
      const cached = batchIdByKey.get(key);
      if (cached) return cached;
      const found = await prisma.batch.findFirst({
        where: { name: batchName, academicYear: academicYearTitle },
        select: { id: true },
      });
      if (found) batchIdByKey.set(key, found.id);
      return found?.id ?? null;
    };

    for (const cls of input.classes) {
      const batchId = await resolveBatchId(cls.academicYearTitle, cls.batchName);
      if (!batchId) {
        classes.push({
          item: cls,
          status: "failed",
          error: `Batch "${cls.batchName}" could not be resolved`,
        });
        continue;
      }
      try {
        const created = await classService.createClass({
          name: cls.name,
          grade: cls.grade,
          academicYear: cls.academicYearTitle,
          batchId,
          classTeacher: undefined,
          description: undefined,
          parentClass: undefined,
          isActive: true,
        } satisfies CreateClassDto);
        classIdByKey.set(`${cls.academicYearTitle}::${cls.batchName}::${cls.name}`, created.id);
        classes.push({ item: cls, status: "created" });
      } catch (error) {
        const serviceError = error as ServiceError;
        const duplicate = serviceError.statusCode === 409 && isDuplicateConflict(serviceError.message);
        classes.push({
          item: cls,
          status: duplicate ? "already_exists" : "failed",
          error: serviceError.message,
        });
      }
    }

    const resolveClassId = async (
      academicYearTitle: string,
      batchName: string,
      className: string,
    ): Promise<{ id: string; grade: string } | null> => {
      const key = `${academicYearTitle}::${batchName}::${className}`;
      const cachedId = classIdByKey.get(key);
      if (cachedId) {
        const row = await prisma.class.findUnique({ where: { id: cachedId }, select: { id: true, grade: true } });
        return row ? { id: row.id, grade: row.grade } : null;
      }
      const found = await prisma.class.findFirst({
        where: { name: className, academicYear: academicYearTitle, parentClass: null },
        select: { id: true, grade: true },
      });
      if (found) classIdByKey.set(key, found.id);
      return found ?? null;
    };

    for (const section of input.sections) {
      const parent = await resolveClassId(
        section.academicYearTitle,
        section.batchName,
        section.parentClassName,
      );
      if (!parent) {
        sections.push({
          item: section,
          status: "failed",
          error: `Class "${section.parentClassName}" could not be resolved`,
        });
        continue;
      }
      try {
        await classService.createClass({
          name: section.name,
          grade: parent.grade,
          academicYear: section.academicYearTitle,
          parentClass: parent.id,
          batchId: undefined,
          classTeacher: undefined,
          description: undefined,
          isActive: true,
        } satisfies CreateClassDto);
        sections.push({ item: section, status: "created" });
      } catch (error) {
        const serviceError = error as ServiceError;
        const duplicate = serviceError.statusCode === 409 && isDuplicateConflict(serviceError.message);
        sections.push({
          item: section,
          status: duplicate ? "already_exists" : "failed",
          error: serviceError.message,
        });
      }
    }

    return { academicYears, batches, classes, sections };
  }
}

export { createServiceError };
export const academicHierarchyService = new AcademicHierarchyService();
