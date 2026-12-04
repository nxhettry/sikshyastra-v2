/**
 * Fresh-setup reset: discards a school's academic structure and everything
 * hanging off it, while preserving its accounting.
 *
 *   npx ts-node --transpile-only scripts/reset-academics.ts --school demo
 *   npx ts-node --transpile-only scripts/reset-academics.ts --school demo --apply
 *
 * Dry-run by default: prints exactly what it would delete and changes
 * nothing. --apply performs the deletion in a single transaction.
 *
 * The two halves are not cleanly separable in this schema — AccountingFeeRule,
 * AccountingAdmission and AccountingLedgerEntry all carry classId / sectionId
 * / batchId / academicYearId. "Preserve accounting, discard academics" is only
 * coherent when no surviving accounting row points at a discarded academic
 * one, so that is checked FIRST and the run refuses if any do. Resolve those
 * rows (or accept losing them, and delete them deliberately) rather than
 * reaching for a --force flag: there isn't one, because the result would be
 * accounting rows pointing at classes that no longer exist.
 *
 * Students themselves are preserved — accounting references them, and they are
 * MIS records, not academic structure. Their placement fields are cleared so
 * they can be re-placed into the new structure.
 */
import prisma from "../src/lib/prisma";
import { runWithSchool, runWithoutTenant } from "../src/lib/tenant-context";

const apply = process.argv.includes("--apply");
const schoolFlagIndex = process.argv.indexOf("--school");
const slug = schoolFlagIndex >= 0 ? process.argv[schoolFlagIndex + 1] : undefined;

const p = prisma as unknown as Record<string, any>;

/**
 * Deleted in this order — children before the rows they reference, so the
 * transaction never trips an FK. Course/Batch/Class/AcademicYear come last.
 */
const PURGE_ORDER = [
  "studentEnrollment",
  "batchPlacement",
  "academicTerm",
  "classHistory",
  "promotionBatch",
  "studentOptionalSubject",
  "syllabus",
  "routinePeriod",
  "routineSlot",
  "classRoutine",
  "schedule",
  "homework",
  "logbook",
  "examResultAssignment",
  "examResult",
  "examAuditLog",
  "examVersion",
  "examSchedule",
  "symbolNumber",
  "symbolSequence",
  "examSymbolScheme",
  "exam",
  "classTestResult",
  "classTest",
  "attendanceLog",
  "studentAttendance",
  "studentBulkImportRow",
  "studentBulkImportBatch",
  "subject",
  "class",
  "batch",
  "course",
  "academicYear",
] as const;

/**
 * Accounting models that carry an academic foreign key. classId is a required
 * column on all three, so the question is not which rows reference a class but
 * whether any rows exist at all — every one of them does.
 */
const ACADEMIC_REFERENCES = ["accountingFeeRule", "accountingAdmission", "accountingLedgerEntry"];

/**
 * Cleared on surviving students so they can be re-placed into the new
 * structure. academicYearId is a foreign key into AcademicYear, so this has
 * to happen before the purge rather than after it.
 */
const STUDENT_PLACEMENT_FIELDS = {
  classId: null,
  sectionId: null,
  batchId: null,
  academicYearId: null,
  academicYear: null,
};

async function main() {
  if (!slug) {
    console.error("Pass --school <slug>. Refusing to guess which school to reset.");
    process.exit(1);
  }

  const school = await runWithoutTenant(() =>
    p.school.findFirst({ where: { slug }, select: { id: true, slug: true, schoolName: true } }),
  );
  if (!school) {
    console.error(`No school with slug "${slug}".`);
    process.exit(1);
  }

  console.log(`School: ${school.schoolName} (${school.slug})`);
  console.log(apply ? "Mode:   APPLY — this will delete data\n" : "Mode:   dry-run (pass --apply to delete)\n");

  await runWithSchool(school.id, async () => {
    console.log("Checking whether any preserved accounting row points at academic data…");
    const blockers: string[] = [];

    for (const model of ACADEMIC_REFERENCES) {
      const count = await p[model].count();
      if (count > 0) {
        blockers.push(`  ${model}: ${count} row(s), each pinned to a classId that would be deleted`);
      }
    }

    if (blockers.length > 0) {
      console.error(
        `\nREFUSED — accounting rows reference the academic data this would delete:\n${blockers.join("\n")}\n\n` +
          `Preserving accounting while discarding academics would leave these rows pointing at\n` +
          `classes, batches and years that no longer exist. Resolve them first.`,
      );
      process.exit(1);
    }
    console.log("  none — accounting does not depend on the academic rows below.\n");

    console.log("Academic data to discard:");
    const counts = new Map<string, number>();
    let total = 0;
    for (const model of PURGE_ORDER) {
      const count = await p[model].count();
      counts.set(model, count);
      total += count;
      if (count > 0) console.log(`  ${model.padEnd(26)} ${count}`);
    }
    if (total === 0) console.log("  (nothing — this school has no academic data)");

    // Only profiles that actually carry a placement, so the number reported
    // by the dry run is the number the apply touches.
    const placedStudentsWhere = {
      NOT: { AND: Object.keys(STUDENT_PLACEMENT_FIELDS).map((field) => ({ [field]: null })) },
    };
    const studentsToClear = await p.studentProfile.count({ where: placedStudentsWhere });
    console.log(`\nStudents preserved, placement cleared: ${studentsToClear}`);
    console.log(`Total academic rows to delete:         ${total}`);

    if (!apply) {
      console.log("\nDry run — nothing was changed. Re-run with --apply to perform the reset.");
      return;
    }

    await prisma.$transaction(async (tx) => {
      const t = tx as unknown as Record<string, any>;

      // Before the purge, not after: StudentProfile.academicYearId is a real
      // foreign key into AcademicYear, so deleting the years first fails on
      // StudentProfile_schoolId_academicYearId_fkey.
      if (studentsToClear > 0) {
        const { count } = await t.studentProfile.updateMany({
          where: placedStudentsWhere,
          data: STUDENT_PLACEMENT_FIELDS,
        });
        console.log(`  cleared placement on ${count} student profile(s)`);
      }

      for (const model of PURGE_ORDER) {
        if ((counts.get(model) ?? 0) === 0) continue;
        const { count } = await t[model].deleteMany({});
        console.log(`  deleted ${count} ${model}`);
      }
    });

    console.log("\nDone. The school is ready for a fresh academic setup; its accounting is untouched.");
  });
}

main()
  .catch((error) => {
    console.error("\nFAILED:", error?.message ?? error);
    process.exitCode = 1;
  })
  .finally(() => (prisma as any).$disconnect());
