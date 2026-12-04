import assert from "node:assert/strict";
import { test } from "node:test";
import { planLinks, PlanInput } from "./link-plan";

const SINCE = new Date("2026-11-17T18:15:00.000Z");

const plan = (input: Partial<PlanInput> & Pick<PlanInput, "desired">) =>
  planLinks({ currentIdByUser: new Map(), holderById: new Map(), moveSince: SINCE, ...input });

test("linking a free ID attaches all its unlinked punches", () => {
  const result = plan({ desired: [{ userId: "ram", deviceUserId: "23" }], currentIdByUser: new Map([["ram", null]]) });

  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.userChanges, [{ userId: "ram", before: null, after: "23" }]);
  assert.deepEqual(result.transitions, [{ deviceUserId: "23", fromUserId: null, toUserId: "ram", since: null }]);
});

test("changing a person's ID keeps their old punches with them", () => {
  const result = plan({
    desired: [{ userId: "ram", deviceUserId: "45" }],
    currentIdByUser: new Map([["ram", "23"]]),
    holderById: new Map(),
  });

  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.transitions, [{ deviceUserId: "45", fromUserId: null, toUserId: "ram", since: null }]);
});

test("moving an ID moves only punches from the cut-off", () => {
  const result = plan({
    desired: [
      { userId: "ram", deviceUserId: null },
      { userId: "sita", deviceUserId: "23" },
    ],
    currentIdByUser: new Map([
      ["ram", "23"],
      ["sita", null],
    ]),
    holderById: new Map([["23", "ram"]]),
  });

  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.transitions, [{ deviceUserId: "23", fromUserId: "ram", toUserId: "sita", since: SINCE }]);
});

test("unlinking returns every punch of the ID to unlinked", () => {
  const result = plan({
    desired: [{ userId: "ram", deviceUserId: null }],
    currentIdByUser: new Map([["ram", "23"]]),
  });

  assert.deepEqual(result.transitions, [{ deviceUserId: "23", fromUserId: "ram", toUserId: null, since: null }]);
});

test("a swap inside the set is allowed and moves both IDs", () => {
  const result = plan({
    desired: [
      { userId: "ram", deviceUserId: "2" },
      { userId: "sita", deviceUserId: "1" },
    ],
    currentIdByUser: new Map([
      ["ram", "1"],
      ["sita", "2"],
    ]),
    holderById: new Map([
      ["1", "ram"],
      ["2", "sita"],
    ]),
  });

  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(
    [...result.transitions].sort((a, b) => a.deviceUserId.localeCompare(b.deviceUserId)),
    [
      { deviceUserId: "1", fromUserId: "ram", toUserId: "sita", since: SINCE },
      { deviceUserId: "2", fromUserId: "sita", toUserId: "ram", since: SINCE },
    ]
  );
});

test("claiming an ID held by someone outside the set is a conflict", () => {
  const result = plan({
    desired: [{ userId: "sita", deviceUserId: "23" }],
    currentIdByUser: new Map([["sita", null]]),
    holderById: new Map([["23", "ram"]]),
  });

  assert.deepEqual(result.conflicts, [{ userId: "sita", deviceUserId: "23", reason: "id_taken", heldByUserId: "ram" }]);
});

test("the same ID for two people and the same person twice are conflicts", () => {
  const result = plan({
    desired: [
      { userId: "ram", deviceUserId: "5" },
      { userId: "sita", deviceUserId: "5" },
      { userId: "ram", deviceUserId: "6" },
    ],
  });

  assert.deepEqual(
    result.conflicts.map((conflict) => `${conflict.userId}:${conflict.reason}`).sort(),
    ["ram:duplicate_id", "ram:duplicate_user", "sita:duplicate_id"]
  );
});
