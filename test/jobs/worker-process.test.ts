import { type ChildProcess, spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { runNextJob } from "@/lib/server/core/jobs/runner";
import { registry } from "@/worker/registry";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";
import { enqueueFor, jobRow, makeDue } from "./helpers";

beforeAll(useTestEnv);

let a: string;
let child: ChildProcess | undefined;

beforeEach(async () => {
  await resetTables();
  a = (await createSchool("koshi")).id;
});
afterEach(() => {
  child?.kill("SIGKILL");
  child = undefined;
});

const startWorkerProcess = () =>
  // One node process (the tsx CLI would add a wrapper that SIGKILL leaves orphaned).
  spawn(process.execPath, ["--import", "tsx", "--conditions=react-server", "worker/index.ts"], {
    env: { ...process.env, JOB_CONCURRENCY: "1", LOG_LEVEL: "silent" },
    stdio: "ignore",
  });

const waitFor = async (check: () => Promise<boolean>, timeoutMs = 15_000) => {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (await check()) return;
    await sleep(100);
  }
  throw new Error("timed out");
};

describe("the worker process", () => {
  it("runs queued jobs and stops cleanly on SIGTERM", async () => {
    const { id } = await enqueueFor(a, { type: "NOOP", payload: { steps: 2 } });
    child = startWorkerProcess();
    await waitFor(async () => (await jobRow(id)).status === "DONE");
    const exited = new Promise<number | null>((resolve) => child!.once("exit", resolve));
    child.kill("SIGTERM");
    expect(await exited).toBe(0);
  });

  it("a SIGKILLed worker's job is finished by the next worker", async () => {
    const { id } = await enqueueFor(a, { type: "NOOP", payload: { steps: 100, delayMs: 100 } });
    child = startWorkerProcess();
    await waitFor(async () => ((await jobRow(id)).progress as { done?: number } | null)?.done !== undefined);
    child.kill("SIGKILL");
    await new Promise((resolve) => child!.once("exit", resolve));
    expect((await jobRow(id)).status).toBe("RUNNING");

    // Its lease would run out in a minute; expire it now instead of waiting.
    await makeDue(id);
    expect(await runNextJob(registry)).toEqual({ jobId: id, outcome: "DONE" });
    expect(await jobRow(id)).toMatchObject({ status: "DONE", attempts: 2, progress: { done: 100, total: 100 } });
  }, 40_000);
});
