import { apiClient } from "@/lib/api/client";
import { studentRecordsApi } from "./api";
import assert from "node:assert/strict";
import { test } from "node:test";
import type { StudentRecordListItem, StudentRecordListResponse } from "./api";
import { loadMarksRoster } from "./marks-roster";

function student(id: string, roll?: string, fullname = id): StudentRecordListItem {
  return {
    id, fullname, username: id, phone: "", isActive: true,
    createdAt: "", updatedAt: "",
    profile: roll === undefined ? null : {
      id, rollNumber: roll, status: "active", guardianCount: 0,
      documentCount: 0, timelineCount: 0, completion: null,
    },
  };
}

function page(items: StudentRecordListItem[], total = items.length): StudentRecordListResponse {
  return {
    items, filters: {},
    summary: { totalStudents: total, activeStudents: total, inactiveStudents: 0, profilesCompleted: 0, totalDocuments: 0 },
    pagination: { page: 1, limit: 100, offset: 0, total, totalPages: Math.ceil(total / 100) },
  };
}

test("natural roll order, missing rolls last, deterministic ties, original records preserved", async () => {
  const input = [
    student("missing"), student("ten", "10"), student("two", "2"),
    student("blank", "  "), student("a10", "A10"), student("a2", "A2"),
    student("one-z", "01", "Zoe"), student("one-b", " 1 ", "Amy"),
    student("one-a", "1", "Amy"),
  ];
  const originalIds = input.map((s) => s.id);
  const rows = await loadMarksRoster({ classId: "section", subjectId: "math" }, async () => page(input));
  assert.deepEqual(rows.map((s) => s.id), ["one-a", "one-b", "one-z", "two", "ten", "a2", "a10", "blank", "missing"]);
  assert.deepEqual(input.map((s) => s.id), originalIds);
  for (const row of rows) assert.equal(row, input.find((s) => s.id === row.id));
  assert.equal(rows[1].profile?.rollNumber, " 1 ");
});

test("loads all pages with the same filters and sorts across page boundaries", async () => {
  const input = Array.from({ length: 205 }, (_, i) => student(String(205 - i), String(205 - i)));
  const offsets: number[] = [];
  const rows = await loadMarksRoster({ classId: "section", subjectId: "math", parentClassId: "parent" }, async (filters) => {
    assert.equal(filters?.classId, "section");
    assert.equal(filters?.subjectId, "math");
    assert.equal(filters?.status, "active");
    assert.equal(filters?.limit, 100);
    const offset = filters?.offset ?? 0;
    offsets.push(offset);
    return page(input.slice(offset, offset + 100), input.length);
  });
  assert.deepEqual(offsets, [0, 100, 200]);
  assert.deepEqual(rows.map((s) => s.id), Array.from({ length: 205 }, (_, i) => String(i + 1)));
});

test("empty section falls back to parent while keeping subject filtering", async () => {
  const classes: string[] = [];
  const rows = await loadMarksRoster({ classId: "section", subjectId: "math", parentClassId: "parent" }, async (filters) => {
    classes.push(filters!.classId!);
    assert.equal(filters?.subjectId, "math");
    return page(filters?.classId === "section" ? [] : [student("two", "2"), student("one", "1")]);
  });
  assert.deepEqual(classes, ["section", "parent"]);
  assert.deepEqual(rows.map((s) => s.id), ["one", "two"]);
});

test("later page errors and prematurely empty pages reject the entire roster", async () => {
  for (const empty of [false, true]) {
    await assert.rejects(loadMarksRoster({ classId: "section", subjectId: "math" }, async (filters) => {
      if (!filters?.offset) return page([student("one", "1")], 2);
      if (empty) return page([], 2);
      throw new Error("Page failed");
    }), empty ? /Incomplete/ : /Page failed/);
  }
});


test("student API ordering is opt-in and historical year is forwarded", async () => {
  const original = apiClient.get;
  const urls: string[] = [];
  apiClient.get = (async (url: string) => { urls.push(url); return page([]); }) as typeof apiClient.get;
  try {
    await studentRecordsApi.getAll({ classId: "class" });
    await studentRecordsApi.getAll({ classId: "class", sortBy: "classRoll", academicYearId: "past" });
    assert.equal(new URL(urls[0], "https://local").searchParams.has("sortBy"), false);
    const params = new URL(urls[1], "https://local").searchParams;
    assert.equal(params.get("sortBy"), "classRoll");
    assert.equal(params.get("academicYearId"), "past");
  } finally { apiClient.get = original; }
});
