/**
 * One-off backfill for the StudentProfile.status casing bug: some rows were
 * written as lowercase "active" (accounting admission/promotion paths) while
 * attendance and dashboard reads filter on uppercase "ACTIVE". This finds and
 * fixes the mismatched rows per school.
 *
 *   npx ts-node scripts/backfill-student-status-case.ts              # dry-run, every school
 *   npx ts-node scripts/backfill-student-status-case.ts --apply       # persist changes, every school
 *   npx ts-node scripts/backfill-student-status-case.ts --school demo --apply
 */
import prisma from "../src/lib/prisma";
import { runWithSchool } from "../src/lib/tenant-context";

const apply = process.argv.includes("--apply");
const schoolFlagIndex = process.argv.indexOf("--school");
const onlySlug = schoolFlagIndex >= 0 ? process.argv[schoolFlagIndex + 1] : undefined;

const runForSchool = async (schoolId: string, slug: string) => {
  await runWithSchool(schoolId, async () => {
    const mismatched = await prisma.studentProfile.findMany({
      where: { status: "active" },
      select: { id: true, userId: true },
    });

    console.log(`\n=== "${slug}" ${apply ? "(APPLYING)" : "(DRY RUN)"} ===`);
    console.log(`StudentProfile rows with status "active" : ${mismatched.length}`);

    if (apply && mismatched.length > 0) {
      const result = await prisma.studentProfile.updateMany({
        where: { status: "active" },
        data: { status: "ACTIVE" },
      });
      console.log(`Updated to "ACTIVE"                       : ${result.count}`);
    }
  });
};

async function main() {
  const schools = await prisma.school.findMany({ select: { id: true, slug: true } });
  const targets = onlySlug ? schools.filter((s) => s.slug === onlySlug) : schools;

  if (targets.length === 0) {
    console.log(onlySlug ? `No school found with slug "${onlySlug}".` : "No schools found.");
    return;
  }

  for (const school of targets) {
    await runForSchool(school.id, school.slug);
  }

  if (!apply) {
    console.log("\nDry run complete. Re-run with --apply to persist changes.");
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
