import { examPrisma, examRepo } from "./exam.repo";
import { examSymbolRepository } from "./exam-symbol.repo";
import { nextSymbolNumber } from "../../lib/symbol-sequence";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import NepaliDate from "nepali-date-converter";
import type { GenerateSymbolNumbersDto, SymbolSchemeUpsertDto } from "./exam-symbol.dto";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const DEFAULT_TEMPLATE = "{ADM}-{CLASS}-{SEQ:4}";
const DEFAULT_CODE_BY_TYPE: Record<string, string> = {
  TERMINAL: "TERM",
  FINAL: "ANN",
  PRE_BOARD: "PRE",
  UNIT_TEST: "UT",
  OTHER: "OTH",
};

// Best-effort short class code from the Class row's own name/grade — this
// codebase has no dedicated "class code" field, so this is a pragmatic,
// disclosed default (see docs/dates-routine-exams-TODO.md phase 6): strip
// to alphanumerics, uppercase, cap at 6 chars.
const shortClassCode = (label: string): string =>
  label
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 6)
    .toUpperCase() || "CLS";

const WORD_YEAR: Record<string, string> = {
  first: "1",
  second: "2",
  third: "3",
  fourth: "4",
};

/**
 * Course-structure code derived from the Class row's display name/grade,
 * e.g. "PCL in G.m 2nd Year" | "General Medicine First Year" | "GM3"
 * → "GM1" | "GM2" | "GM3". Unknown programs fall back to shortClassCode
 * so non-GM courses keep the previous behaviour.
 */
export const courseClassCode = (label: string): string => {
  const lower = label.toLowerCase();

  let year = "";
  const ordinal = lower.match(/(1st|2nd|3rd|4th)/);
  if (ordinal) {
    year = { "1st": "1", "2nd": "2", "3rd": "3", "4th": "4" }[ordinal[1]] ?? "";
  } else {
    const word = lower.match(/\b(first|second|third|fourth)\b/);
    if (word) {
      year = WORD_YEAR[word[1]] ?? "";
    } else {
      const gmDigit = lower.match(/\bgm\s*([1-4])\b/);
      const yearDigit =
        gmDigit?.[1] ??
        lower.match(/\byear\s*([1-4])\b/)?.[1] ??
        lower.match(/\b([1-4])\s*(?:st|nd|rd|th)?\s*year\b/)?.[1] ??
        "";
      year = yearDigit;
    }
  }

  const isGM =
    /\bgm\b/.test(lower) ||
    /general\s*medicine/.test(lower) ||
    /\bg\s*\.\s*m\b/.test(lower) ||
    (/\bpcl\b/.test(lower) && /\bg\s*\.?\s*m\b/.test(lower));
  if (isGM) return `GM${year || ""}`.trim() || "GM";

  return shortClassCode(label);
};

/**
 * Admission BS year for the {ADM} token, converted from the AD
 * StudentProfile.admissionDate via nepali-date-converter (same library the
 * frontend uses in src/lib/bs-format.ts). Falls back to the exam's own
 * academic year when the student has no usable admission date, so a missing
 * date degrades to the old behaviour instead of producing a blank segment.
 */
export const admissionBsYear = (
  admissionDate: Date | string | null | undefined,
  fallbackAcademicYear: string,
): string => {
  const fallback = fallbackAcademicYear.slice(0, 4) || fallbackAcademicYear;
  try {
    if (!admissionDate) return fallback;
    const d =
      admissionDate instanceof Date
        ? admissionDate
        : new Date(admissionDate as string);
    if (isNaN(d.getTime())) return fallback;
    // Rebuild from UTC parts so the server timezone can't shift the BS year.
    const localDate = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    return String(new (NepaliDate as any)(localDate).getYear());
  } catch {
    return fallback;
  }
};

class ExamSymbolService {
  async getScheme(examType: string) {
    return examSymbolRepository.findScheme(examType);
  }

  async upsertScheme(data: SymbolSchemeUpsertDto) {
    return examSymbolRepository.upsertScheme(data.examType, data.code, data.template);
  }

  private async resolveTemplate(examType: string, examSymbolPrefix: string | null) {
    if (examSymbolPrefix) {
      // Per-exam override: the whole template, not just the code.
      return { template: examSymbolPrefix, code: DEFAULT_CODE_BY_TYPE[examType] ?? "OTH" };
    }

    const scheme = await examSymbolRepository.findScheme(examType);
    if (scheme && scheme.isActive) {
      return { template: scheme.template, code: scheme.code };
    }

    return { template: DEFAULT_TEMPLATE, code: DEFAULT_CODE_BY_TYPE[examType] ?? "OTH" };
  }

  /**
   * Idempotent and additive: only students with no existing SymbolNumber
   * for this exam get one. Re-running after enrolling a new student only
   * fills that student's number — existing numbers are never recomputed
   * or reassigned. One transaction per class-section, so a partial
   * failure never leaves that class-section half-numbered.
   */
  async generate(examId: string, data: GenerateSymbolNumbersDto, actorId?: string) {
    const exam = await examRepo.findUnique({ where: { id: examId } });
    if (!exam) throw createServiceError("Exam not found", 404);

    const targetClassSectionIds =
      data.classSectionIds && data.classSectionIds.length > 0
        ? data.classSectionIds.filter((id: string) => exam.classSectionIds.includes(id))
        : exam.classSectionIds;

    if (targetClassSectionIds.length === 0) {
      throw createServiceError("No class-sections to generate for", 400);
    }

    const { template, code } = await this.resolveTemplate(exam.examType, exam.symbolPrefix);
    const schoolId = getCurrentSchoolId();

    const results: { classSectionId: string; created: number; skipped: number }[] = [];

    for (const classSectionId of targetClassSectionIds) {
      let roster = await examSymbolRepository.findRosterForClassSection(classSectionId);
      if (exam.retakeOfId) {
        const examResults = await examPrisma.examResult.findMany({ where: { examId, classSectionId }, select: { studentId: true } });
        const ids = [...new Set(examResults.map((r: any) => r.studentId))];
        const profiles = ids.length ? await examPrisma.studentProfile.findMany({ where: { OR: [{ id: { in: ids } }, { userId: { in: ids } }] }, select: { id: true, userId: true } }) : [];
        const allowed = new Set<string>(ids);
        profiles.forEach((p: any) => { allowed.add(p.id); allowed.add(p.userId); });
        roster = roster.filter((student) => allowed.has(student.studentUserId));
      }
      const classInfo = await examSymbolRepository.findClassLabel(classSectionId);
      const classCode = courseClassCode(classInfo?.grade || classInfo?.name || "CLS");

      let created = 0;
      let skipped = 0;

      await examPrisma.$transaction(async (tx: any) => {
        for (const student of roster) {
          const admissionYear = admissionBsYear(
            (student as { admissionDate?: Date | string | null }).admissionDate ??
              null,
            exam.academicYear,
          );
          const { symbolNo, sequence } = await nextSymbolNumber(
            tx,
            schoolId,
            template,
            {
              academicYear: exam.academicYear,
              admissionYear,
              examTypeCode: code,
              classCode,
              sectionCode: "",
            },
          );

          // ON CONFLICT DO NOTHING, not a separate findUnique-then-create:
          // two concurrent generate() calls for the same exam otherwise both
          // pass the "does this exist yet?" check before either commits,
          // and the second one's create() throws P2002 — which would abort
          // this WHOLE transaction (every other student in this
          // class-section too), not just skip that one student. A raw
          // conflict-safe insert makes the race land on "skip", never on
          // "crash the batch". (A concurrent double-generate can still
          // waste an allocated sequence number on the loser — an accepted
          // gap, not a collision; nextVoucherNumber has the same trade-off.)
          const inserted = (await tx.$queryRawUnsafe(
            `
              INSERT INTO "SymbolNumber"
                ("id", "schoolId", "examId", "studentId", "classSectionId", "symbolNo", "sequence", "examType", "academicYear", "issuedAt", "issuedBy")
              VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, now(), $9)
              ON CONFLICT ("examId", "studentId") DO NOTHING
              RETURNING "id"
            `,
            schoolId,
            examId,
            student.studentUserId,
            classSectionId,
            symbolNo,
            sequence,
            exam.examType,
            exam.academicYear,
            actorId ?? null
          )) as Array<{ id: string }>;

          if (inserted.length > 0) {
            created += 1;
          } else {
            skipped += 1;
          }
        }
      });

      results.push({ classSectionId, created, skipped });
    }

    return { results };
  }

  async listByExam(examId: string, classSectionId?: string) {
    return examSymbolRepository.findByExam(examId, classSectionId);
  }
}

export const examSymbolService = new ExamSymbolService();
export { createServiceError };
