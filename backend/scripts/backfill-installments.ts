/**
 * Backfill: builds the installment schedule of every active admission in each
 * school's current (default) academic year. Cycles already billed become
 * BILLED rows from the ledger; the rest of the session is scheduled PENDING.
 * Earlier years stay ledger-only. Safe to re-run: billed rows are only written
 * for admissions without a schedule, pending rows are always rebuilt.
 *
 *   npx tsx scripts/backfill-installments.ts                 # every school
 *   npx tsx scripts/backfill-installments.ts --school demo
 */
import prisma from "../src/lib/prisma";
import { runWithSchool } from "../src/lib/tenant-context";
import { installmentService } from "../src/features/accounting/installment.service";
import { yearAdmissionFilter } from "../src/features/accounting/course-session.service";

const schoolFlagIndex = process.argv.indexOf("--school");
const onlySlug = schoolFlagIndex >= 0 ? process.argv[schoolFlagIndex + 1] : undefined;

const db = prisma as any;

const runForSchool = (schoolId: string, slug: string) =>
  runWithSchool(schoolId, async () => {
    const year = await db.academicYear.findFirst({ where: { isDefault: true } });
    if (!year) {
      console.log(`"${slug}": no default academic year, skipped`);
      return;
    }
    const admissions = await db.accountingAdmission.findMany({
      where: { ...yearAdmissionFilter(year), status: "active" },
    });
    let failed = 0;
    for (const admission of admissions) {
      try {
        await installmentService.ensureSchedule(db, admission);
      } catch (error) {
        failed += 1;
        console.error(`  ${admission.admissionNo}:`, (error as Error).message);
      }
    }
    console.log(`"${slug}" ${year.title}: ${admissions.length - failed} schedules built, ${failed} failed`);
  });

const main = async () => {
  const schools = await db.school.findMany({
    where: onlySlug ? { slug: onlySlug } : { isActive: true },
    select: { id: true, slug: true },
  });
  for (const school of schools) await runForSchool(school.id, school.slug);
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
