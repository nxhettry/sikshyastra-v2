/**
 * One-off backfill: writes a "initial" ClassHistory row for every active
 * StudentProfile that has a classId but no ClassHistory row yet, so the
 * audit trail isn't empty for students who existed before this project.
 * fromClassId is left null — the backfill has no way to know what class (if
 * any) preceded their current one.
 *
 * Idempotent — safe to re-run; skips a student who already has any
 * ClassHistory row (backfilled or real).
 *
 *   npx ts-node scripts/backfill-class-history-initial.ts               # dry-run, every school
 *   npx ts-node scripts/backfill-class-history-initial.ts --apply        # persist changes, every school
 *   npx ts-node scripts/backfill-class-history-initial.ts --school demo --apply
 */
import prisma from "../src/lib/prisma";
import { runWithSchool } from "../src/lib/tenant-context";

const apply = process.argv.includes("--apply");
const schoolFlagIndex = process.argv.indexOf("--school");
const onlySlug = schoolFlagIndex >= 0 ? process.argv[schoolFlagIndex + 1] : undefined;

const BACKFILL_ACTOR = "system-backfill";

// Cast pattern matches every other tenant-scoped-model repo — the
// tenant-scoping client extension injects schoolId at runtime, but the
// generated CreateManyInput type still demands it statically.
const classHistoryModel = prisma.classHistory as any;

const runForSchool = async (schoolId: string, slug: string) => {
  await runWithSchool(schoolId, async () => {
    console.log(`\n=== "${slug}" ${apply ? "(APPLYING)" : "(DRY RUN)"} ===`);

    const profiles = await prisma.studentProfile.findMany({
      where: { classId: { not: null }, status: "ACTIVE" },
      select: { userId: true, classId: true },
    });

    const existingHistoryStudentIds = new Set(
      (
        await classHistoryModel.findMany({
          where: { studentUserId: { in: profiles.map((p) => p.userId) } },
          select: { studentUserId: true },
        })
      ).map((h: { studentUserId: string }) => h.studentUserId),
    );

    const missing = profiles.filter((p) => !existingHistoryStudentIds.has(p.userId));

    console.log(`Active students with a class : ${profiles.length}`);
    console.log(`Already have history         : ${profiles.length - missing.length}`);
    console.log(`Would backfill               : ${missing.length}`);

    if (apply && missing.length > 0) {
      await classHistoryModel.createMany({
        data: missing.map((p) => ({
          studentUserId: p.userId,
          fromClassId: null,
          toClassId: p.classId!,
          changedBy: BACKFILL_ACTOR,
          reason: "initial",
        })),
      });
      console.log(`Backfilled                   : ${missing.length}`);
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
