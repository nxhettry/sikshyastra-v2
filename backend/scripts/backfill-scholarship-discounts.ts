/**
 * Backfill: existing ACTIVE scholarship awards were stored without ever
 * touching the student ledger. This applies each award's discount to the
 * periods already billed inside its validity window, using the same
 * calculator + transaction as a new retroactive award.
 *
 * Idempotent — periods/heads an award already discounted are skipped.
 *
 *   npx tsx scripts/backfill-scholarship-discounts.ts                # dry-run, every school
 *   npx tsx scripts/backfill-scholarship-discounts.ts --apply         # persist changes
 *   npx tsx scripts/backfill-scholarship-discounts.ts --school demo --apply
 */
import prisma from "../src/lib/prisma";
import { runWithSchool } from "../src/lib/tenant-context";
import { scholarshipService } from "../src/features/accounting/scholarship.service";
import {
  commitAwardPlan,
  planAwardForStudent,
} from "../src/features/accounting/scholarship-ledger.service";
import { toCalcAward } from "../src/features/accounting/scholarship-calculator";

const apply = process.argv.includes("--apply");
const schoolFlagIndex = process.argv.indexOf("--school");
const onlySlug = schoolFlagIndex >= 0 ? process.argv[schoolFlagIndex + 1] : undefined;
const ACTOR = "system-backfill";

const db = prisma as any;

const runForSchool = async (schoolId: string, slug: string) => {
  await runWithSchool(schoolId, async () => {
    console.log(`\n=== "${slug}" ${apply ? "(APPLYING)" : "(DRY RUN)"} ===`);
    await scholarshipService.expireElapsed();

    const awards = await db.studentScholarship.findMany({
      where: { status: "ACTIVE", durationType: { not: "ONE_TIME" } },
      include: { scheme: true, student: { select: { userId: true } } },
    });

    let grand = 0;
    for (const award of awards) {
      const userId = award.student.userId;
      const calc = toCalcAward(award);

      const run = async (client: any) => {
        const items = await planAwardForStudent(client, userId, calc);
        const total = apply
          ? await commitAwardPlan(client, { awardId: award.id, items, actorId: ACTOR, noteReason: `Scholarship: ${award.scheme.name}` })
          : items.reduce((s: number, i: { total: number }) => s + i.total, 0);
        return { items, total };
      };

      const { items, total } = apply
        ? await db.$transaction((tx: any) => run(tx), { timeout: 60000 })
        : await run(db);

      if (items.length > 0) {
        console.log(
          `${award.scheme.name} / student ${userId}: ${items.length} period(s), Rs ${total}`,
        );
      }
      grand += total;
    }
    console.log(`Awards checked: ${awards.length} — total discount ${apply ? "applied" : "to apply"}: Rs ${grand}`);
  });
};

async function main() {
  const schools = await prisma.school.findMany({ select: { id: true, slug: true } });
  const targets = onlySlug ? schools.filter((s) => s.slug === onlySlug) : schools;
  for (const school of targets) await runForSchool(school.id, school.slug);
  if (!apply) console.log("\nDry run complete. Re-run with --apply to persist changes.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
