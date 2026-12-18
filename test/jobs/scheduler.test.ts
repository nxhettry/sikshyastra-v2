import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/server/core/db";
import { runAsPlatform } from "@/lib/server/core/tenant";
import { dailyAt, every, type Schedule, tickSchedules } from "@/worker/scheduler";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

let a: string;
let b: string;
let suspended: string;

beforeEach(async () => {
  await resetTables();
  a = (await createSchool("koshi")).id;
  b = (await createSchool("gandaki")).id;
  suspended = (await createSchool("karnali")).id;
  await runAsPlatform(() => db().school.update({ where: { id: suspended }, data: { status: "SUSPENDED", suspendedReason: "Unpaid" } }));
});

const jobs = () => runAsPlatform(() => db().job.findMany({ orderBy: { createdAt: "asc" } }));

const platform: Schedule = { name: "p", slot: every(60), scope: "platform", job: { type: "NOOP", payload: {} } };
const perSchool: Schedule = { name: "s", slot: dailyAt("02:00"), scope: "schools", job: { type: "NOOP", payload: {} } };

describe("slots", () => {
  it("every(n) changes slot each n minutes", () => {
    const t = new Date("2026-12-18T00:00:00Z");
    expect(every(60)(t)).toBe(every(60)(new Date(t.getTime() + 59 * 60_000)));
    expect(every(60)(t)).not.toBe(every(60)(new Date(t.getTime() + 60 * 60_000)));
  });

  it("dailyAt is the Nepal day once the time has passed", () => {
    // 02:00 NPT = 20:15 UTC the day before.
    expect(dailyAt("02:00")(new Date("2026-12-17T20:14:00Z"))).toBeNull();
    expect(dailyAt("02:00")(new Date("2026-12-17T20:15:00Z"))).toBe("2026-12-18");
    expect(dailyAt("02:00")(new Date("2026-12-18T18:14:00Z"))).toBe("2026-12-18");
    expect(() => dailyAt("25:00")).toThrow();
  });
});

describe("tickSchedules", () => {
  it("fires each slot once, even with concurrent ticks", async () => {
    const now = new Date("2026-12-18T00:00:00Z");
    const fired = await Promise.all([tickSchedules([platform], now), tickSchedules([platform], now), tickSchedules([platform], now)]);
    expect(fired.flat()).toEqual(["p"]);
    expect(await tickSchedules([platform], new Date(now.getTime() + 60 * 60_000))).toEqual(["p"]);
    expect((await jobs()).map((j) => j.schoolId)).toEqual([null, null]);
  });

  it("per-school schedules enqueue one job per live school", async () => {
    await tickSchedules([perSchool], new Date("2026-12-18T00:00:00Z"));
    const schools = (await jobs()).map((j) => j.schoolId).sort();
    expect(schools).toEqual([a, b].sort());
    expect(schools).not.toContain(suspended);
  });

  it("does nothing before the first slot of the day", async () => {
    expect(await tickSchedules([perSchool], new Date("2026-12-17T20:00:00Z"))).toEqual([]);
  });
});
