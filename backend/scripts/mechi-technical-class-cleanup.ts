/**
 * One-off, single-school data fix for Jaya Shree Muktinath Mechi Technical
 * Training Academy (slug: mechi-technical) — see the "Mechi Technical Class
 * Cleanup" section of the fiscal-year/course-structure design doc for the
 * full root-cause writeup. Summary: each of its 3 academic years has two
 * Class records for the same cohort — a descriptively-named
 * "PCL in G.m 1st/2nd/3rd Year" and a "Section A" duplicate whose `grade`
 * field is the literal string "first_year" for all three (reused
 * identically regardless of program-year). StudentProfile.classId and
 * AccountingAdmission.classId already point at the descriptive classes; only
 * the 23 curriculum subjects sit on the "Section A" duplicates.
 *
 * Decision (Option A, confirmed): keep the descriptively-named classes as
 * canonical, move the 23 subjects onto them, retire the 3 "Section A"
 * records (isActive: false — matching the codebase's existing soft-delete
 * convention, not a hard delete), then set FiscalYear "2083-2084" as this
 * school's current fiscal year (batch 1 is presently active there).
 *
 * Verified safe against the local production-data clone before writing this:
 * of every model with a classId/sectionId field (StudentProfile, Subject,
 * Syllabus, Logbook, Homework, AccountingFeeRule, AccountingAdmission,
 * AccountingLedgerEntry, Class.parentClass, Class.batchId), only
 * Subject.classId references the 3 "Section A" ids — exactly 23 rows, matching
 * the design doc's count. The three target classes currently have 0 subjects,
 * so there is no @@unique([schoolId, code, classId]) collision risk in
 * re-pointing them.
 *
 * This school's ids are hard-coded, not looked up generically — this fixes
 * one specific client's data, not a general shape every school could hit.
 *
 *   npx ts-node scripts/mechi-technical-class-cleanup.ts            # dry-run
 *   npx ts-node scripts/mechi-technical-class-cleanup.ts --apply     # persist
 */
import prisma from "../src/lib/prisma";
import { runWithSchool } from "../src/lib/tenant-context";
import { fiscalYearRepository } from "../src/features/fiscal-year/fiscal-year.repo";
import { fiscalYearService } from "../src/features/fiscal-year/fiscal-year.service";

const apply = process.argv.includes("--apply");

const SCHOOL_SLUG = "mechi-technical";
const CURRENT_FISCAL_YEAR_TITLE = "2083-2084";

// Section A (duplicate, holds the 23 subjects) -> PCL in G.m Nth Year (canonical, keeps).
const CLASS_PAIRS = [
  { sectionA: "37764a73-ee8f-498b-92f4-a25d01f0e6c2", canonical: "f4809079-094a-459b-86f7-239d4f6f62e9", label: "1st Year" },
  { sectionA: "81acdbd3-a249-4fee-9fa9-0a4a0bb9f5f4", canonical: "2dcf7d77-6f31-4e65-b72d-ad63cab09941", label: "2nd Year" },
  { sectionA: "8486be56-b226-428c-8e1d-b2866c6a2ec6", canonical: "710487c9-6f76-4c12-812b-caa3fcf705f0", label: "3rd Year" },
] as const;

async function main() {
  const school = await prisma.school.findFirst({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error(`School "${SCHOOL_SLUG}" not found — nothing to do.`);

  await runWithSchool(school.id, async () => {
    console.log(`=== ${SCHOOL_SLUG} ${apply ? "(APPLYING)" : "(DRY RUN)"} ===\n`);

    let totalMoved = 0;
    for (const pair of CLASS_PAIRS) {
      const [sectionAClass, canonicalClass, existingOnTarget] = await Promise.all([
        prisma.class.findUnique({ where: { id: pair.sectionA }, select: { id: true, name: true, isActive: true } }),
        prisma.class.findUnique({ where: { id: pair.canonical }, select: { id: true, name: true } }),
        prisma.subject.count({ where: { classId: pair.canonical } }),
      ]);
      if (!sectionAClass || !canonicalClass) {
        throw new Error(`[${pair.label}] Expected class id(s) not found — refusing to guess. Check CLASS_PAIRS against current data.`);
      }

      const subjects = await prisma.subject.findMany({
        where: { classId: pair.sectionA },
        select: { id: true, code: true, name: true },
      });

      console.log(
        `[${pair.label}] "${sectionAClass.name}" (${pair.sectionA}) -> "${canonicalClass.name}" (${pair.canonical}): ` +
          `${subjects.length} subject(s) to move, target currently has ${existingOnTarget}.`,
      );
      for (const s of subjects) console.log(`    - ${s.code} ${s.name}`);

      if (apply && subjects.length > 0) {
        await prisma.subject.updateMany({
          where: { classId: pair.sectionA },
          data: { classId: pair.canonical },
        });
      }
      totalMoved += subjects.length;

      if (apply) {
        await prisma.class.update({ where: { id: pair.sectionA }, data: { isActive: false } });
      }
    }

    console.log(`\nSubjects moved: ${totalMoved}`);
    console.log(`Section A classes retired (isActive: false): ${apply ? CLASS_PAIRS.length : 0}${apply ? "" : " (dry run)"}`);

    const targetFiscalYear = await fiscalYearRepository.findByTitle(CURRENT_FISCAL_YEAR_TITLE);
    if (!targetFiscalYear) {
      console.log(`\nFiscalYear "${CURRENT_FISCAL_YEAR_TITLE}" not found for this school — run backfill-course-and-fiscal-year.ts first.`);
    } else if (targetFiscalYear.isCurrent) {
      console.log(`\nFiscalYear "${CURRENT_FISCAL_YEAR_TITLE}" is already current — nothing to do.`);
    } else {
      console.log(
        `\nFiscalYear "${CURRENT_FISCAL_YEAR_TITLE}" (status: ${targetFiscalYear.status}) would be set current.`,
      );
      if (apply) {
        await fiscalYearService.setCurrent(targetFiscalYear.id);
        console.log(`Set "${CURRENT_FISCAL_YEAR_TITLE}" as the current fiscal year.`);
      }
    }

    if (!apply) {
      console.log("\nDry run complete. Re-run with --apply to persist changes.");
    }
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
