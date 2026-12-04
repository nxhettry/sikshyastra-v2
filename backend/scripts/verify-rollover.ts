/**
 * Dev smoke test for the term/placement enrollment model, run against the
 * seeded `demo` school:
 *
 *   npx ts-node --transpile-only scripts/verify-rollover.ts
 *
 * Exercises year -> term generation, course levels, batch placement cells,
 * rollover preview/commit, replay idempotency, and year-scoped history.
 * It CREATES AND DELETES data under a VERIFY- prefix (and a temporary
 * current fiscal year, if the school has none), so point it at a
 * development database only. Exits non-zero if any assertion fails.
 */
import prisma from "../src/lib/prisma";
import { runWithSchool, runWithoutTenant } from "../src/lib/tenant-context";
import { academicYearService } from "../src/features/academic-year/academic-year.service";
import { academicTermService } from "../src/features/academic-term/academic-term.service";
import { courseService } from "../src/features/course/course.service";
import { enrollmentService } from "../src/features/enrollment/enrollment.service";
import { placementRepository } from "../src/features/placement/placement.repo";
import { placementService } from "../src/features/placement/placement.service";
import { rolloverService } from "../src/features/rollover/rollover.service";
import { fiscalYearService } from "../src/features/fiscal-year/fiscal-year.service";

const P = (m: string) => console.log(m);
const ok = (c: boolean, m: string) => { P(`${c ? "  PASS" : "  FAIL"}  ${m}`); if (!c) process.exitCode = 1; };
const p: any = prisma;

async function main() {
  const school = await runWithoutTenant(() => p.school.findFirst({ where: { slug: "demo" } }));
  if (!school) throw new Error("demo school missing — run npm run seed");
  const actor = await runWithSchool(school.id, () => p.user.findFirst({ where: { role: "principal" } }));
  const actorId = actor?.id ?? "system";
  const tag = `VERIFY-${Date.now()}`;

  // Leftovers from an aborted earlier run would trip the overlapping-dates
  // guard, so clear anything this script created before starting.
  await runWithSchool(school.id, async () => {
    await p.promotionBatch.deleteMany({ where: { reason: { startsWith: "Rollover — " } } });
    const stale = await p.academicYear.findMany({ where: { title: { startsWith: "VERIFY-" } } });
    const staleIds = stale.map((y: any) => y.id);
    const staleUsers = await p.user.findMany({ where: { username: { startsWith: "verify-" } } });
    const staleUserIds = staleUsers.map((u: any) => u.id);
    if (staleUserIds.length) {
      await p.studentEnrollment.deleteMany({ where: { studentUserId: { in: staleUserIds } } });
      await p.accountingLedgerEntry.deleteMany({ where: { studentUserId: { in: staleUserIds } } });
      await p.accountingAdmission.deleteMany({ where: { studentUserId: { in: staleUserIds } } });
      await p.classHistory.deleteMany({ where: { studentUserId: { in: staleUserIds } } });
      await p.studentProfile.deleteMany({ where: { userId: { in: staleUserIds } } });
      await p.user.deleteMany({ where: { id: { in: staleUserIds } } });
    }
    const staleBatches = await p.batch.findMany({ where: { name: { startsWith: "VERIFY-" } } });
    for (const b of staleBatches) await p.batchPlacement.deleteMany({ where: { batchId: b.id } });
    await p.batch.deleteMany({ where: { name: { startsWith: "VERIFY-" } } });
    const staleCourses = await p.course.findMany({ where: { title: { startsWith: "VERIFY-" } } });
    for (const c of staleCourses) await p.class.deleteMany({ where: { courseId: c.id } });
    await p.course.deleteMany({ where: { title: { startsWith: "VERIFY-" } } });
    if (staleIds.length) {
      await p.academicTerm.deleteMany({ where: { academicYearId: { in: staleIds } } });
      await p.academicYear.deleteMany({ where: { id: { in: staleIds } } });
    }
    if (stale.length) P(`  (cleared ${stale.length} leftover academic year(s) from a previous run)`);
  });

  // Promotion posts accounting entries, which resolve the school's current
  // fiscal year and refuse to write without one. The seeded demo school has
  // none, so stand one up for the run and drop it again in cleanup.
  let tempFiscalYearId: string | null = null;
  await runWithSchool(school.id, async () => {
    await p.fiscalYear.deleteMany({ where: { title: "FY-VERIFY" } });
    const current = await p.fiscalYear.findFirst({ where: { isCurrent: true } });
    if (!current) {
      const fy: any = await fiscalYearService.createFiscalYear({
        title: "FY-VERIFY", startDate: "2024-04-01", endDate: "2026-03-31", isCurrent: true,
      } as any, actorId);
      tempFiscalYearId = fy._id ?? fy.id;
      P("  (created a temporary current fiscal year for this run)");
    }
  });

  await runWithSchool(school.id, async () => {
    P("\n1. Academic year creation auto-generates terms");
    const y1: any = await academicYearService.createAcademicYear({
      title: `${tag}-2024-2025`,
      englishStartDate: "2024-04-01", englishEndDate: "2025-03-31",
      nepaliStartDate: {}, nepaliEndDate: {}, description: "verify", isDefault: false,
    } as any, actorId);
    const y1Id = y1._id ?? y1.id;
    const terms1 = await academicTermService.listByYear(y1Id);
    ok(terms1.length === 1, `year 1 got ${terms1.length} term(s), expected 1`);
    ok(terms1[0]?.name === "Full Year", `term named "${terms1[0]?.name}", expected "Full Year"`);

    const y2: any = await academicYearService.createAcademicYear({
      title: `${tag}-2025-2026`,
      englishStartDate: "2025-04-01", englishEndDate: "2026-03-31",
      nepaliStartDate: {}, nepaliEndDate: {}, description: "verify", isDefault: false,
    } as any, actorId);
    const y2Id = y2._id ?? y2.id;

    P("\n1b. Semester and trimester years generate their own terms");
    for (const [type, expected, firstName] of [
      ["SEMESTER", 2, "Semester 1"],
      ["TRIMESTER", 3, "Trimester 1"],
    ] as Array<[string, number, string]>) {
      const startYear = type === "SEMESTER" ? 2040 : 2042;
      const probe: any = await academicYearService.createAcademicYear({
        title: `${tag}-${startYear}`.slice(0, 20),
        englishStartDate: `${startYear}-04-01`, englishEndDate: `${startYear + 1}-03-31`,
        nepaliStartDate: {}, nepaliEndDate: {}, isDefault: false, termType: type } as any, actorId);
      const probeId = probe._id ?? probe.id;
      const probeTerms = await academicTermService.listByYear(probeId);
      ok(probeTerms.length === expected, `${type} year got ${probeTerms.length} term(s), expected ${expected}`);
      ok(probeTerms[0]?.name === firstName, `${type} first term "${probeTerms[0]?.name}", expected "${firstName}"`);
      // The split must land exactly on the year end, not a rounded boundary.
      const lastEnd = new Date(probeTerms[probeTerms.length - 1].endDate).toISOString().slice(0, 10);
      ok(lastEnd === `${startYear + 1}-03-31`, `${type} last term ends ${lastEnd}, expected ${startYear + 1}-03-31`);
      await p.academicTerm.deleteMany({ where: { academicYearId: probeId } });
      await p.academicYear.deleteMany({ where: { id: probeId } });
    }

    P("\n2. Course auto-generates its levels");
    const course: any = await courseService.createCourse({ title: `${tag}-BIT`, durationYears: 3, system: "annual" } as any, actorId);
    const levels = (course.classes ?? []).slice().sort((a: any, b: any) => a.levelNumber - b.levelNumber);
    ok(levels.length === 3, `course has ${levels.length} levels, expected 3`);

    P("\n3. Batch + initial enrollment creates a placement cell");
    const batch = await p.batch.create({ data: {
      schoolId: school.id, name: `${tag}-Batch`, academicYearId: y1Id,
      academicYear: y1.title, courseId: course.id, createdBy: actorId } });

    const students: string[] = [];
    for (const n of ["Alpha", "Bravo", "Charlie"]) {
      const u = await p.user.create({ data: {
        schoolId: school.id, fullname: `${tag} ${n}`, username: `${tag}-${n}`.toLowerCase(),
        phone: `98${Math.floor(Math.random() * 100000000)}`, password: "x", role: "student", isActive: true } });
      await p.studentProfile.create({ data: { schoolId: school.id, userId: u.id, status: "ACTIVE" } });
      students.push(u.id);
      await enrollmentService.createInitialEnrollment({
        studentUserId: u.id, batchId: batch.id, classId: levels[0].id, academicYearId: y1Id } as any, actorId);
    }

    const cell = await placementRepository.findByBatchAndTerm(batch.id, terms1[0].id);
    ok(!!cell, "placement cell created for (batch, term)");
    ok(cell?.classId === levels[0].id, "placement pinned to level 1");
    const allCells = await placementRepository.findByBatch(batch.id);
    ok(allCells.length === 1, `3 students share ${allCells.length} cell(s), expected 1`);

    P("\n4. Rollover preview");
    const preview = await rolloverService.previewRollover(course.id);
    const g = preview.groups.filter((x) => x.students.length > 0);
    ok(g.length === 1 && g[0].students.length === 3, `preview found ${g[0]?.students.length ?? 0} students in 1 group`);
    ok(g[0]?.targetClassId === levels[1].id, "preview targets level 2");

    P("\n5. Rollover commit (2 of 3 students; Charlie excluded)");
    const terms2 = await academicTermService.listByYear(y2Id);
    const commit: any = await rolloverService.commitRollover(course.id, {
      targetAcademicYearId: y2Id, termId: terms2[0].id,
      dueHandling: "carry_forward", includedStudentIds: [students[0], students[1]] } as any, actorId);
    if (commit.succeeded !== 2) {
      P("  commit results: " + JSON.stringify(commit.results, null, 2));
    }
    ok(commit.succeeded === 2, `committed ${commit.succeeded}, expected 2`);
    ok(!!commit.rolloverRunId, "commit returned a rolloverRunId");

    const y2Cell = await placementRepository.findByBatchAndTerm(batch.id, terms2[0].id);
    ok(!!y2Cell, "year-2 placement cell created");
    ok(y2Cell?.classId === levels[1].id, "year-2 cell pinned to level 2");

    const charlie = await enrollmentService.getCurrent(students[2]);
    ok(charlie?.classId === levels[0].id, "excluded student untouched at level 1");

    P("\n6a. IDEMPOTENCY — replaying the same promotion is a no-op");
    const before = await p.studentEnrollment.count({ where: { studentUserId: { in: students } } });
    const alphaRow = await enrollmentService.getCurrent(students[0]);
    const replay = await enrollmentService.promoteEnrollment({
      studentUserId: students[0], batchId: batch.id, classId: levels[1].id,
      academicYearId: y2Id, termId: terms2[0].id } as any, actorId);
    ok(replay.id === alphaRow?.id, "replay returned the existing row rather than a new one");
    const afterReplay = await p.studentEnrollment.count({ where: { studentUserId: { in: students } } });
    ok(before === afterReplay, `enrollment rows ${before} -> ${afterReplay} on replay (must be unchanged)`);

    P("\n6b. Re-rolling the same term is refused, not silently applied");
    // The rollover recomputes targets from current state, so a second run
    // aims the batch at level 3 while its year-2 cell is pinned to level 2 —
    // one batch, two levels, one term. The placement guard must reject it.
    let refusal = "";
    const rerun: any = await rolloverService.commitRollover(course.id, {
      targetAcademicYearId: y2Id, termId: terms2[0].id,
      dueHandling: "carry_forward", includedStudentIds: [students[0], students[1]] } as any, actorId);
    refusal = rerun.results?.find((r: any) => r.error)?.error ?? "";
    ok(rerun.succeeded === 0, `re-roll promoted ${rerun.succeeded} students, expected 0`);
    ok(/already enrolled for that term at a different level/.test(refusal), `refused with the (student, term) guard's message`);
    ok(rerun.enrollmentSyncFailed === 0, `pre-flight caught it, so no post-hoc sync failures (${rerun.enrollmentSyncFailed})`);
    const lvl3Admissions = await p.accountingAdmission.count({
      where: { studentUserId: { in: students }, classId: levels[2].id } });
    ok(lvl3Admissions === 0, `no accounting admission written at level 3 (${lvl3Admissions}), accounting must not run ahead of enrollment`);
    const after = await p.studentEnrollment.count({ where: { studentUserId: { in: students } } });
    ok(before === after, `enrollment rows ${before} -> ${after} after re-roll (must be unchanged)`);
    const cellsAfter = await placementRepository.findByBatch(batch.id);
    ok(cellsAfter.length === 2, `placement cells ${cellsAfter.length}, expected 2 (one per term)`);

    P("\n7. Year-scoped history — year 1 still shows year-1 state");
    const y1Rows = await p.studentEnrollment.findMany({ where: { termId: terms1[0].id } });
    ok(y1Rows.length === 3, `year 1 still has ${y1Rows.length} enrollment rows, expected 3`);
    ok(y1Rows.every((r: any) => r.classId === levels[0].id), "all year-1 rows still pinned to level 1");

    P("\n7a. A run is reconstructable — rows link back to their PromotionBatch");
    const y2Rows = await p.studentEnrollment.findMany({ where: { termId: terms2[0].id } });
    ok(y2Rows.length === 2, `year 2 has ${y2Rows.length} enrollment rows, expected 2`);
    const pbIds = [...new Set(y2Rows.map((r: any) => r.promotionBatchId))];
    ok(pbIds.length === 1 && !!pbIds[0], `both rows share one promotionBatchId (${pbIds.length} distinct)`);
    const pb = await p.promotionBatch.findUnique({ where: { id: pbIds[0] } });
    ok(!!pb, "that promotionBatchId resolves to a real PromotionBatch row");
    const histories = await p.classHistory.findMany({ where: { promotionBatchId: pbIds[0] } });
    ok(histories.length === 2, `ClassHistory links ${histories.length} rows to the run, expected 2`);
    // The run tags the placement cell, not each enrollment row — a cell is
    // what a run creates, and the rows reach it through placementId.
    const y2CellTagged = await placementRepository.findByBatchAndTerm(batch.id, terms2[0].id);
    ok(y2CellTagged?.rolloverRunId === commit.rolloverRunId, "the placement cell carries the rollover run id");
    ok(y2Rows.every((r: any) => r.placementId === y2CellTagged?.id), "every year-2 row points at that cell");

    P("\n7b. Placement reads the academics screens are built on");
    const grid = await placementService.getTermGrid(terms2[0].id);
    ok(grid.cells.length === 1, `year-2 term grid has ${grid.cells.length} cell(s), expected 1`);
    ok(grid.cells[0]?.classId === levels[1].id, "grid cell sits at level 2");
    ok(grid.cells[0]?.studentCount === 2, `grid cell counts ${grid.cells[0]?.studentCount} students, expected 2`);
    ok(grid.cells[0]?.batchName === `${tag}-Batch`, "grid cell resolved the batch name");

    const timeline = await placementService.getBatchTimeline(batch.id);
    ok(timeline.length === 2, `batch timeline has ${timeline.length} entries, expected 2`);
    ok(
      timeline[0]?.levelNumber === 1 && timeline[1]?.levelNumber === 2,
      "timeline runs level 1 -> level 2 in term order",
    );
    ok(timeline[0]?.studentCount === 1, `level-1 entry counts ${timeline[0]?.studentCount} student, expected 1 (only Charlie stayed)`);

    P("\n8. CLEANUP");
    await p.studentEnrollment.deleteMany({ where: { studentUserId: { in: students } } });
    await p.batchPlacement.deleteMany({ where: { batchId: batch.id } });
    await p.accountingLedgerEntry.deleteMany({ where: { studentUserId: { in: students } } });
    await p.accountingAdmission.deleteMany({ where: { studentUserId: { in: students } } });
    await p.classHistory.deleteMany({ where: { studentUserId: { in: students } } });
    await p.studentProfile.deleteMany({ where: { userId: { in: students } } });
    await p.user.deleteMany({ where: { id: { in: students } } });
    await p.batch.delete({ where: { id: batch.id } });
    await p.class.deleteMany({ where: { courseId: course.id } });
    await p.course.delete({ where: { id: course.id } });
    await p.academicTerm.deleteMany({ where: { academicYearId: { in: [y1Id, y2Id] } } });
    // Every commit writes a PromotionBatch, including the one in 6b whose
    // students were all refused — match on the batch, not just the ids the
    // successful run produced.
    await p.promotionBatch.deleteMany({ where: { targetBatchId: batch.id } });
    await p.academicYear.deleteMany({ where: { id: { in: [y1Id, y2Id] } } });
    if (tempFiscalYearId) await p.fiscalYear.deleteMany({ where: { id: tempFiscalYearId } });
    P("  cleaned up");
  });
}

main().catch((e) => { console.error("\nFATAL:", e?.message ?? e); process.exitCode = 1; })
  .finally(() => p.$disconnect());
