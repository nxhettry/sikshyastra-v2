import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/server/core/db";
import { nextNumber, nextSequence } from "@/lib/server/core/sequences";
import { runWithSchool } from "@/lib/server/core/tenant";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

let a: string;
let b: string;

beforeEach(async () => {
  await resetTables();
  a = (await createSchool("koshi")).id;
  b = (await createSchool("gandaki")).id;
});

const take = (school: string, key = "RCT-2083/84-{SEQ}") =>
  runWithSchool(school, () => db().$transaction((tx) => nextSequence(tx, key)));

describe("number sequences", () => {
  it("counts from 1 per school and key", async () => {
    expect([await take(a), await take(a), await take(a, "JV-2083/84-{SEQ}"), await take(b)]).toEqual([1, 2, 1, 1]);
  });

  it("concurrent takers get distinct, gap-free numbers", async () => {
    const taken = await Promise.all(Array.from({ length: 25 }, () => take(a)));
    expect([...taken].sort((x, y) => x - y)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
  });

  it("a rolled-back transaction gives its number back", async () => {
    await take(a);
    await expect(
      runWithSchool(a, () =>
        db().$transaction(async (tx) => {
          await nextSequence(tx, "RCT-2083/84-{SEQ}");
          throw new Error("receipt failed");
        }),
      ),
    ).rejects.toThrow("receipt failed");
    expect(await take(a)).toBe(2);
  });

  it("concurrent takers with failures still leave no gaps", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 20 }, (_, i) =>
        runWithSchool(a, () =>
          db().$transaction(async (tx) => {
            const n = await nextSequence(tx, "RCT-2083/84-{SEQ}");
            if (i % 3 === 0) throw new Error("rollback");
            return n;
          }),
        ),
      ),
    );
    const committed = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])).sort((x, y) => x - y);
    expect(committed).toEqual(Array.from({ length: committed.length }, (_, i) => i + 1));
  });

  it("formats from a template", async () => {
    const number = await runWithSchool(a, () => db().$transaction((tx) => nextNumber(tx, "RCT-{FY}-{SEQ:5}", { FY: "2083/84" })));
    expect(number).toBe("RCT-2083/84-00001");
  });
});
