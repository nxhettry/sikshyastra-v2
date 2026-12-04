/**
 * CLI runner for the billing reconcile/backfill.
 *
 *   npx ts-node scripts/reconcile-billing.ts                     # dry-run, every school
 *   npx ts-node scripts/reconcile-billing.ts --apply              # persist changes, every school
 *   npx ts-node scripts/reconcile-billing.ts --school demo        # dry-run, one school
 *   npx ts-node scripts/reconcile-billing.ts --school demo --apply
 */
import { reconcileBilling } from "../src/features/accounting/reconcile";
import prisma from "../src/lib/prisma";
import { runWithSchool } from "../src/lib/tenant-context";

const apply = process.argv.includes("--apply");
const schoolFlagIndex = process.argv.indexOf("--school");
const onlySlug = schoolFlagIndex >= 0 ? process.argv[schoolFlagIndex + 1] : undefined;

const runForSchool = async (schoolId: string, slug: string) => {
  const report = await runWithSchool(schoolId, () => reconcileBilling({ dryRun: !apply }));

  console.log(`\n=== Reconcile "${slug}" ${report.dryRun ? "(DRY RUN)" : "(APPLIED)"} ===`);
  console.log(`Admissions processed : ${report.totalAdmissions}`);
  console.log(`Balances changed     : ${report.changedBalances}`);
  console.log(`Invariant failures   : ${report.invariantFailures}`);

  const changed = report.rows.filter((r) => Math.abs(r.diff) >= 0.01);
  if (changed.length) {
    console.log(`\nChanged balances:`);
    for (const r of changed) {
      console.log(
        `  ${r.admissionNo}: ${r.oldBalance} → ${r.newBalance} (Δ ${r.diff}, advance ${r.advanceCredit}, ${r.buckets} buckets)`
      );
    }
  }

  const failures = report.rows.filter((r) => !r.invariantHolds);
  if (failures.length) {
    console.log(`\n⚠️  INVARIANT FAILURES:`);
    for (const r of failures) {
      console.log(`  ${r.admissionNo}: balance ${r.newBalance}`);
    }
    return false;
  }

  console.log(`\n✅ Invariant holds for all ${report.totalAdmissions} admissions.`);
  return true;
};

const main = async () => {
  const schools = onlySlug
    ? await prisma.school.findMany({ where: { slug: onlySlug } })
    : await prisma.school.findMany({ where: { isActive: true } });

  if (schools.length === 0) {
    console.error(onlySlug ? `No school found with slug "${onlySlug}"` : "No active schools found");
    process.exitCode = 1;
    return;
  }

  let allHold = true;
  for (const school of schools) {
    const holds = await runForSchool(school.id, school.slug);
    allHold = allHold && holds;
  }

  if (!allHold) {
    process.exitCode = 1;
  }
};

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
