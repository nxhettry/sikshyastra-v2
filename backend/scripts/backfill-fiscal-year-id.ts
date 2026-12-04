/**
 * One-off backfill: stamps fiscalYearId on existing AccountingLedgerEntry,
 * AccountingReceipt, MonthlyBillingRun, and JournalEntry rows, computed from
 * each row's own business date (entryDate / paymentDate / billingMonth /
 * date — NOT createdAt, which is when the row was typed into the system and
 * can lag or lead the transaction it represents for backdated entries)
 * matched against that school's FiscalYear ranges — never from a student's
 * admission-year tag (see the design doc's root-cause section for why that
 * tag can't be trusted for this).
 *
 * Run backfill-course-and-fiscal-year.ts first — a school with no
 * FiscalYear rows yet will have every row land in the "unmatched" report.
 *
 * Idempotent — only touches rows where fiscalYearId is currently null.
 * Rows whose business date doesn't fall inside any of the school's
 * FiscalYear ranges are printed in an unmatched report instead of guessed
 * at; resolve those manually (fix the FiscalYear ranges, or the row's date)
 * before cutting the accounting write paths over to requiring fiscalYearId.
 *
 *   npx ts-node scripts/backfill-fiscal-year-id.ts               # dry-run, every school
 *   npx ts-node scripts/backfill-fiscal-year-id.ts --apply        # persist changes, every school
 *   npx ts-node scripts/backfill-fiscal-year-id.ts --school demo --apply
 */
import prisma from "../src/lib/prisma";
import { runWithSchool } from "../src/lib/tenant-context";

const apply = process.argv.includes("--apply");
const schoolFlagIndex = process.argv.indexOf("--school");
const onlySlug = schoolFlagIndex >= 0 ? process.argv[schoolFlagIndex + 1] : undefined;

type FiscalYearRange = { id: string; title: string; startDate: Date; endDate: Date };

const findFiscalYearFor = (date: Date, ranges: FiscalYearRange[]): FiscalYearRange | undefined =>
  ranges.find((r) => date >= r.startDate && date <= r.endDate);

// billingMonth is stored as "YYYY-MM", not a DateTime — resolve it to the
// first of that month for range comparison, which is closer to the actual
// billing period than runAt (when the cron happened to execute).
const parseBillingMonth = (billingMonth: string): Date => {
  const [year, month] = billingMonth.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1));
};

const TARGET_MODELS = [
  { name: "accountingLedgerEntry", label: "AccountingLedgerEntry", dateField: "entryDate" },
  { name: "accountingReceipt", label: "AccountingReceipt", dateField: "paymentDate" },
  { name: "monthlyBillingRun", label: "MonthlyBillingRun", dateField: "billingMonth" },
  { name: "journalEntry", label: "JournalEntry", dateField: "date" },
] as const;

const runForSchool = async (schoolId: string, slug: string) => {
  await runWithSchool(schoolId, async () => {
    console.log(`\n=== "${slug}" ${apply ? "(APPLYING)" : "(DRY RUN)"} ===`);

    const fiscalYears = (await prisma.fiscalYear.findMany({
      select: { id: true, title: true, startDate: true, endDate: true },
    })) as FiscalYearRange[];

    if (fiscalYears.length === 0) {
      console.log("No FiscalYear rows for this school yet — every row will be unmatched. Run backfill-course-and-fiscal-year.ts first.");
    }

    for (const { name, label, dateField } of TARGET_MODELS) {
      const model = (prisma as any)[name];
      const rows: Array<Record<string, unknown> & { id: string }> = await model.findMany({
        where: { fiscalYearId: null },
        select: { id: true, [dateField]: true },
      });

      let matched = 0;
      const unmatched: string[] = [];

      for (const row of rows) {
        const rawDate = row[dateField];
        const businessDate = dateField === "billingMonth" ? parseBillingMonth(rawDate as string) : (rawDate as Date);
        const fy = findFiscalYearFor(businessDate, fiscalYears);
        if (!fy) {
          unmatched.push(`${row.id} (${dateField} ${String(rawDate)})`);
          continue;
        }
        matched++;
        if (apply) {
          await model.update({ where: { id: row.id }, data: { fiscalYearId: fy.id } });
        }
      }

      console.log(`${label.padEnd(24)}: ${rows.length} without fiscalYearId, ${matched} matched, ${unmatched.length} unmatched`);
      if (unmatched.length > 0) {
        console.log(`  Unmatched ${label} ids:`);
        for (const id of unmatched) console.log(`    - ${id}`);
      }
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
