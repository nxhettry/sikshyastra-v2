import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/server/core/db";
import { runNextJob } from "@/lib/server/core/jobs/runner";
import { setStorage, storage } from "@/lib/server/core/storage";
import { runAsPlatform, runWithSchool } from "@/lib/server/core/tenant";
import { registry } from "@/worker/registry";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";
import { SAMPLES } from "../helpers/files";
import { enqueueFor, jobRow } from "./helpers";

beforeAll(() => {
  useTestEnv();
  setStorage(undefined);
});

let a: string;

beforeEach(async () => {
  await resetTables();
  a = (await createSchool("koshi")).id;
});

const DAY = 24 * 60 * 60_000;

const storedFile = async (deletedDaysAgo: number | null) => {
  const id = randomUUID();
  const key = `schools/${a}/2026/${id}.pdf`;
  await storage().put(key, SAMPLES["application/pdf"], "application/pdf");
  await runWithSchool(a, () =>
    db().file.create({
      data: {
        id,
        schoolId: a,
        objectKey: key,
        sha256: Buffer.alloc(32, 1),
        mime: "application/pdf",
        sizeBytes: SAMPLES["application/pdf"].byteLength,
        originalName: "x.pdf",
        ownerEntity: "student",
        ownerId: randomUUID(),
        deletedAt: deletedDaysAgo === null ? null : new Date(Date.now() - deletedDaysAgo * DAY),
      },
    }),
  );
  return { id, key };
};

const exists = async (id: string) => (await runAsPlatform(() => db().file.findUnique({ where: { id } }))) !== null;

describe("FILES_PURGE", () => {
  it("removes rows and objects deleted over 30 days ago, keeps the rest", async () => {
    const old = await storedFile(31);
    const recent = await storedFile(5);
    const live = await storedFile(null);
    const referenced = await storedFile(40);
    await runWithSchool(a, () =>
      db().user.create({ data: { schoolId: a, kind: "STAFF", nameEn: "R", phone: "+9779800000002", photoFileId: referenced.id } }),
    );

    const { id } = await enqueueFor(null, { type: "FILES_PURGE", payload: {} });
    expect((await runNextJob(registry))?.outcome).toBe("DONE");
    expect((await jobRow(id)).result).toEqual({ removed: 1, kept: 1, more: false });

    expect(await exists(old.id)).toBe(false);
    expect(await storage().digest(old.key, 1024)).toBeNull();
    for (const f of [recent, live, referenced]) {
      expect(await exists(f.id)).toBe(true);
      expect(await storage().digest(f.key, 1024)).not.toBeNull();
    }
  });
});
