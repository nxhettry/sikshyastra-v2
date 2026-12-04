/**
 * One-off backfill for the FiscalYear/Course structure project: gives every
 * existing school (1) a default Course, so pre-existing Class/Batch rows
 * have somewhere to hang once a school turns on course_structure_management,
 * and (2) one FiscalYear per existing AcademicYear row (same title/dates),
 * with isCurrent mirroring whichever AcademicYear currently has isDefault.
 *
 * Idempotent — safe to re-run. Skips a school that already has a default
 * Course, and skips an AcademicYear that already has a matching FiscalYear
 * (matched by title).
 *
 *   npx ts-node scripts/backfill-course-and-fiscal-year.ts               # dry-run, every school
 *   npx ts-node scripts/backfill-course-and-fiscal-year.ts --apply        # persist changes, every school
 *   npx ts-node scripts/backfill-course-and-fiscal-year.ts --school demo --apply
 */
import prisma from "../src/lib/prisma";
import { runWithSchool } from "../src/lib/tenant-context";

const apply = process.argv.includes("--apply");
const schoolFlagIndex = process.argv.indexOf("--school");
const onlySlug = schoolFlagIndex >= 0 ? process.argv[schoolFlagIndex + 1] : undefined;

const DEFAULT_COURSE_TITLE = "Grades 1-12";
const BACKFILL_ACTOR = "system-backfill";

// Cast pattern matches every other tenant-scoped-model repo (see
// fiscal-year.repo.ts, course.repo.ts) — the tenant-scoping client
// extension injects schoolId at runtime, but the generated CreateInput type
// still demands it statically since these scripts call the model directly
// rather than through a repo.
const courseModel = prisma.course as any;
const fiscalYearModel = prisma.fiscalYear as any;

const runForSchool = async (schoolId: string, slug: string) => {
  await runWithSchool(schoolId, async () => {
    console.log(`\n=== "${slug}" ${apply ? "(APPLYING)" : "(DRY RUN)"} ===`);

    const existingDefaultCourse = await courseModel.findFirst({ where: { isDefault: true } });
    if (existingDefaultCourse) {
      console.log(`Default course           : already exists ("${existingDefaultCourse.title}") — skipping`);
    } else {
      console.log(`Default course           : would create "${DEFAULT_COURSE_TITLE}" (12 levels, annual)`);
      if (apply) {
        await courseModel.create({
          data: {
            title: DEFAULT_COURSE_TITLE,
            totalLevels: 12,
            levelUnit: "year",
            promotionCadence: "annual",
            isDefault: true,
            createdBy: BACKFILL_ACTOR,
          },
        });
      }
    }

    const academicYears = await prisma.academicYear.findMany({
      orderBy: { englishStartDate: "asc" },
    });

    let created = 0;
    let skipped = 0;

    for (const year of academicYears) {
      const existing = await fiscalYearModel.findFirst({ where: { title: year.title } });
      if (existing) {
        skipped++;
        continue;
      }

      const now = new Date();
      const status = now < year.englishStartDate ? "upcoming" : "active";

      console.log(
        `FiscalYear "${year.title}"  : would create (${year.englishStartDate.toISOString().slice(0, 10)} → ${year.englishEndDate.toISOString().slice(0, 10)}, isCurrent=${year.isDefault})`,
      );

      if (apply) {
        try {
          await fiscalYearModel.create({
            data: {
              title: year.title,
              startDate: year.englishStartDate,
              endDate: year.englishEndDate,
              status,
              isCurrent: year.isDefault,
              createdBy: BACKFILL_ACTOR,
            },
          });
        } catch (err: any) {
          // Two AcademicYear rows both flagged isDefault would race on the
          // partial unique index — surface it instead of silently dropping
          // the isCurrent flag on the second one.
          if (err?.code === "P2002") {
            console.warn(
              `  ⚠️  Could not set isCurrent on "${year.title}" — another FiscalYear already holds it. Created without isCurrent; resolve manually.`,
            );
            await fiscalYearModel.create({
              data: {
                title: year.title,
                startDate: year.englishStartDate,
                endDate: year.englishEndDate,
                status,
                isCurrent: false,
                createdBy: BACKFILL_ACTOR,
              },
            });
          } else {
            throw err;
          }
        }
      }
      created++;
    }

    console.log(`FiscalYears created      : ${created}`);
    console.log(`FiscalYears skipped      : ${skipped} (already existed)`);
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
