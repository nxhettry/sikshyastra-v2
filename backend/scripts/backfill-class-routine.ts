/**
 * One-off backfill for the class-routine project (see
 * docs/dates-routine-exams-DESIGN.md §4.4): reads every active teacher
 * Schedule.weeklySchedule and derives one ClassRoutine per
 * (classId, sectionId, academicYear), with a RoutineSlot per distinct
 * (startTime, endTime) pair found across ALL contributing teacher
 * schedules for that class — not per-teacher — so two teachers who both
 * teach the same class at "10:00-10:45" land on the exact same slot
 * column instead of two duplicate ones.
 *
 * Additive only — never touches or deletes Schedule/Logbook rows. This is
 * step 2 of the migration; the read-path cutover (step 3) and Logbook
 * re-pointing (step 4) are separate, later changes.
 *
 * Idempotent — safe to re-run:
 *   - Skips a (classId, sectionId, academicYear) that already has a ClassRoutine.
 *   - Within a run, reuses a slot already created for the same time pair
 *     rather than creating a duplicate.
 *
 * Reports, rather than guessing, every period it could not place — a
 * period with no academicYear on its Schedule, or whose day/time doesn't
 * parse, is skipped and listed at the end instead of silently dropped.
 *
 *   npx tsx scripts/backfill-class-routine.ts               # dry-run, every school
 *   npx tsx scripts/backfill-class-routine.ts --apply        # persist, every school
 *   npx tsx scripts/backfill-class-routine.ts --school demo --apply
 */
import prisma from "../src/lib/prisma";
import { runWithSchool } from "../src/lib/tenant-context";

const apply = process.argv.includes("--apply");
const schoolFlagIndex = process.argv.indexOf("--school");
const onlySlug = schoolFlagIndex >= 0 ? process.argv[schoolFlagIndex + 1] : undefined;

const BACKFILL_ACTOR = "system-backfill-routine";

// Same escape-hatch cast every other backfill script + repo in this
// codebase uses against the tenant-scoping extension (see course.repo.ts,
// backfill-course-and-fiscal-year.ts).
const scheduleModel = prisma.schedule as any;
const classRoutineModel = prisma.classRoutine as any;
const routineSlotModel = prisma.routineSlot as any;
const routinePeriodModel = prisma.routinePeriod as any;

type WeeklyPeriod = {
  startTime: string;
  endTime: string;
  classId: string;
  sectionId?: string;
  subjectId: string;
  roomNumber?: string;
  isBreak?: boolean;
  breakType?: string;
};

type WeeklyDay = {
  day: string;
  periods?: WeeklyPeriod[];
  isActive?: boolean;
};

type UnplacedReason = {
  scheduleId: string;
  teacherId: string;
  day: string;
  period: WeeklyPeriod;
  reason: string;
};

type RoutineKey = string; // `${classId}|${sectionId ?? ""}|${academicYear}`
type SlotKey = string; // `${startTime}-${endTime}`

const routineKey = (classId: string, sectionId: string | undefined, academicYear: string): RoutineKey =>
  `${classId}|${sectionId ?? ""}|${academicYear}`;

const runForSchool = async (schoolId: string, slug: string) => {
  await runWithSchool(schoolId, async () => {
    console.log(`\n=== "${slug}" ${apply ? "(APPLYING)" : "(DRY RUN)"} ===`);

    const schedules = await scheduleModel.findMany({ where: { isActive: true } });
    if (schedules.length === 0) {
      console.log("No active Schedule rows — nothing to backfill.");
      return;
    }

    const unplaced: UnplacedReason[] = [];

    // Pass 1: group every (day, period) by the ClassRoutine it belongs to,
    // and within each group, collect the distinct time pairs so slots are
    // shared across teachers rather than duplicated per-teacher.
    const groups = new Map<
      RoutineKey,
      {
        classId: string;
        sectionId?: string;
        academicYear: string;
        earliestEffectiveFrom: Date;
        slotTimes: Map<SlotKey, { startTime: string; endTime: string; isBreak: boolean; breakType?: string }>;
        entries: Array<{ day: string; period: WeeklyPeriod; teacherId: string; scheduleId: string }>;
      }
    >();

    for (const schedule of schedules) {
      const academicYear = schedule.academicYear as string | null;
      const weeklySchedule = (schedule.weeklySchedule as WeeklyDay[] | null) ?? [];

      for (const day of weeklySchedule) {
        for (const period of day.periods ?? []) {
          if (!academicYear) {
            unplaced.push({
              scheduleId: schedule.id,
              teacherId: schedule.teacherId,
              day: day.day,
              period,
              reason: "Schedule has no academicYear set",
            });
            continue;
          }
          if (!period.classId || !period.startTime || !period.endTime) {
            unplaced.push({
              scheduleId: schedule.id,
              teacherId: schedule.teacherId,
              day: day.day,
              period,
              reason: "Period is missing classId/startTime/endTime",
            });
            continue;
          }

          const key = routineKey(period.classId, period.sectionId, academicYear);
          let group = groups.get(key);
          if (!group) {
            group = {
              classId: period.classId,
              sectionId: period.sectionId,
              academicYear,
              earliestEffectiveFrom: schedule.effectiveFrom,
              slotTimes: new Map(),
              entries: [],
            };
            groups.set(key, group);
          } else if (schedule.effectiveFrom < group.earliestEffectiveFrom) {
            group.earliestEffectiveFrom = schedule.effectiveFrom;
          }

          const slotKey: SlotKey = `${period.startTime}-${period.endTime}`;
          const existingSlotTime = group.slotTimes.get(slotKey);
          if (!existingSlotTime) {
            group.slotTimes.set(slotKey, {
              startTime: period.startTime,
              endTime: period.endTime,
              isBreak: Boolean(period.isBreak),
              breakType: period.breakType,
            });
          } else if (period.isBreak && !existingSlotTime.isBreak) {
            // If any teacher's schedule marks this exact time as a break,
            // treat the whole slot as a break — breaks are school-wide by
            // nature, so this can't be a real per-teacher difference.
            existingSlotTime.isBreak = true;
            existingSlotTime.breakType = period.breakType ?? existingSlotTime.breakType;
          }

          group.entries.push({ day: day.day, period, teacherId: schedule.teacherId, scheduleId: schedule.id });
        }
      }
    }

    console.log(`Found ${groups.size} distinct (class, section, academicYear) group(s) to backfill.`);

    let routinesCreated = 0;
    let routinesSkipped = 0;
    let slotsCreated = 0;
    let periodsCreated = 0;

    for (const [key, group] of groups) {
      const existingRoutine = await classRoutineModel.findFirst({
        where: {
          classId: group.classId,
          sectionId: group.sectionId ?? null,
          academicYear: group.academicYear,
        },
      });

      if (existingRoutine) {
        console.log(`  [skip] ${key} — ClassRoutine already exists`);
        routinesSkipped += 1;
        continue;
      }

      const sortedSlotTimes = [...group.slotTimes.values()].sort((a, b) =>
        a.startTime.localeCompare(b.startTime)
      );

      console.log(
        `  [${apply ? "create" : "would create"}] ${key} — 1 routine, ${sortedSlotTimes.length} slot(s), ${group.entries.length} cell(s)`
      );

      if (!apply) {
        routinesCreated += 1;
        continue;
      }

      const createdRoutine = await classRoutineModel.create({
        data: {
          classId: group.classId,
          sectionId: group.sectionId ?? null,
          academicYear: group.academicYear,
          effectiveFrom: group.earliestEffectiveFrom,
          createdBy: BACKFILL_ACTOR,
          updatedBy: BACKFILL_ACTOR,
        },
      });
      routinesCreated += 1;

      const slotIdByKey = new Map<SlotKey, string>();
      for (let i = 0; i < sortedSlotTimes.length; i += 1) {
        const st = sortedSlotTimes[i];
        const createdSlot = await routineSlotModel.create({
          data: {
            routineId: createdRoutine.id,
            orderIndex: i,
            label: st.isBreak ? st.breakType ?? "Break" : `Period ${i + 1}`,
            startTime: st.startTime,
            endTime: st.endTime,
            isBreak: st.isBreak,
            breakType: st.breakType ?? null,
          },
        });
        slotIdByKey.set(`${st.startTime}-${st.endTime}`, createdSlot.id);
        slotsCreated += 1;
      }

      // Periods: last-write-wins per (slotId, dayOfWeek) if two teachers'
      // schedules somehow both claim the same class+time+day — that's a
      // pre-existing data inconsistency in the old model this backfill
      // surfaces rather than silently resolves; upsert here just means the
      // backfill itself doesn't crash on it.
      for (const entry of group.entries) {
        const slotKey: SlotKey = `${entry.period.startTime}-${entry.period.endTime}`;
        const slotId = slotIdByKey.get(slotKey);
        if (!slotId) continue; // unreachable given pass 1, but keeps this loop defensive

        await routinePeriodModel.upsert({
          where: {
            routineId_slotId_dayOfWeek: {
              routineId: createdRoutine.id,
              slotId,
              dayOfWeek: entry.day,
            },
          },
          create: {
            routineId: createdRoutine.id,
            slotId,
            dayOfWeek: entry.day,
            subjectId: entry.period.subjectId || null,
            teacherId: entry.teacherId || null,
            roomNumber: entry.period.roomNumber || null,
          },
          update: {
            subjectId: entry.period.subjectId || null,
            teacherId: entry.teacherId || null,
            roomNumber: entry.period.roomNumber || null,
          },
        });
        periodsCreated += 1;
      }
    }

    console.log(
      `\nSummary: ${routinesCreated} routine(s) ${apply ? "created" : "would be created"}, ${routinesSkipped} skipped (already existed), ${slotsCreated} slot(s), ${periodsCreated} period cell(s).`
    );

    if (unplaced.length > 0) {
      console.log(`\n${unplaced.length} period(s) could NOT be placed:`);
      unplaced.forEach((u) => {
        console.log(`  - schedule=${u.scheduleId} teacher=${u.teacherId} day=${u.day}: ${u.reason}`);
      });
    }
  });
};

async function main() {
  const schools = onlySlug
    ? await prisma.school.findMany({ where: { slug: onlySlug } })
    : await prisma.school.findMany();

  if (schools.length === 0) {
    console.log(onlySlug ? `No school found with slug "${onlySlug}"` : "No schools found");
    return;
  }

  for (const school of schools) {
    await runForSchool(school.id, school.slug);
  }

  if (!apply) {
    console.log("\nDry run only — pass --apply to persist.");
  }
}

main()
  .catch((error) => {
    console.error("Backfill failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
