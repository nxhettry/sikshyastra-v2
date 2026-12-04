/**
 * One-off cleanup: symbol numbers issued for the first academic year's exams
 * used the old "{AY}-{TYPE}-{CLASS}{SEC}-{SEQ}" format. This deletes them (and
 * the SymbolSequence counters) so they can be regenerated from the admit card
 * screen using the current "{ADM}-{CLASS}-{SEQ}" format.
 *
 * Counters are removed school-wide: nextSymbolNumber() re-seeds each prefix
 * from MAX(sequence) of the SymbolNumber rows that remain, so numbers kept
 * for other academic years are never re-issued.
 *
 *   npx ts-node scripts/clear-first-year-symbol-numbers.ts              # dry-run, kree + mechi-technical
 *   npx ts-node scripts/clear-first-year-symbol-numbers.ts --apply      # persist
 *   npx ts-node scripts/clear-first-year-symbol-numbers.ts --school kree --apply
 */
import prisma from "../src/lib/prisma";
import { runWithSchool } from "../src/lib/tenant-context";

const TARGET_SLUGS = ["kree", "mechi-technical"];

const apply = process.argv.includes("--apply");
const schoolFlagIndex = process.argv.indexOf("--school");
const onlySlug = schoolFlagIndex >= 0 ? process.argv[schoolFlagIndex + 1] : undefined;

const runForSchool = async (schoolId: string, slug: string) => {
  await runWithSchool(schoolId, async () => {
    console.log(`\n=== "${slug}" ${apply ? "(APPLYING)" : "(DRY RUN)"} ===`);

    const firstYear = await prisma.academicYear.findFirst({
      orderBy: { englishStartDate: "asc" },
      select: { id: true, title: true },
    });
    if (!firstYear) {
      console.log("No academic year found — skipping.");
      return;
    }

    const exams = await prisma.exam.findMany({
      where: { academicYearId: firstYear.id },
      select: { id: true },
    });
    const examIds = exams.map((e) => e.id);
    const where = { examId: { in: examIds } };

    const symbolCount = await prisma.symbolNumber.count({ where });
    const sequenceCount = await prisma.symbolSequence.count();
    const samples = await prisma.symbolNumber.findMany({
      where,
      select: { symbolNo: true },
      take: 3,
    });

    console.log(`First academic year         : ${firstYear.title}`);
    console.log(`Exams in that year          : ${examIds.length}`);
    console.log(`SymbolNumber rows to delete : ${symbolCount}  e.g. ${samples.map((s) => s.symbolNo).join(", ") || "-"}`);
    console.log(`SymbolSequence rows to reset: ${sequenceCount}`);

    if (!apply) return;

    await prisma.$transaction(async (tx) => {
      const deleted = await tx.symbolNumber.deleteMany({ where });
      const reset = await tx.symbolSequence.deleteMany({});
      console.log(`Deleted SymbolNumber        : ${deleted.count}`);
      console.log(`Deleted SymbolSequence      : ${reset.count}`);
    });
  });
};

async function main() {
  const schools = await prisma.school.findMany({ select: { id: true, slug: true } });
  const targets = schools.filter((s) => (onlySlug ? s.slug === onlySlug : TARGET_SLUGS.includes(s.slug)));

  if (targets.length === 0) {
    console.log("No matching school found.");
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
