// End-to-end checks for the device screen API against a real database.
// Run with `npm run test:db` (needs TEST_DATABASE_URL); skipped by `npm test`.
import { testDatabaseUrl } from "../../lib/testing/use-test-database";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, describe, test } from "node:test";
import bcrypt from "bcryptjs";
import app from "../../../app";
import { hashDeviceSecret } from "../../lib/device-secret";
import { nepalDayStart, toNepalDateString } from "../../lib/nepal-time";
import prisma from "../../lib/prisma";
import { runWithSchool, runWithoutTenant } from "../../lib/tenant-context";
import { HttpTestClient, query } from "../../lib/testing/http-test-client";
import { provisionSchool } from "../platform/provisioning";

const PASSWORD = "Test-pass-123";
const DEVICE_SECRET = "attendance-device-db-test-secret";
const DEVICE_SERIAL = "SN-DB-TEST";
const DAY_MS = 86_400_000;

type People = Record<"ram" | "sita" | "hari" | "anil" | "bina" | "chetan" | "dipa", string>;

interface Fixture extends People {
  slug: string;
  schoolId: string;
  departmentId: string;
  classId: string;
  sectionId: string;
}

const DEVICE_USERS = [
  { deviceUserId: "1", name: "admin", isDeviceAdmin: true },
  { deviceUserId: "101", name: "Ram Bahadur Thapa" },
  { deviceUserId: "102", name: "Sita Rai" },
  { deviceUserId: "103", name: "Hari Prasad Sharma" },
  { deviceUserId: "201", name: "Anil Gurung" },
  { deviceUserId: "202", name: "Bina Tamang" },
  { deviceUserId: "203", name: "Chetan Magar" },
  { deviceUserId: "999", name: '=HYPERLINK("x")' },
];
const PUNCHING_IDS = ["101", "102", "103", "201", "202", "203", "999"];

describe("attendance device API", { skip: testDatabaseUrl ? false : "TEST_DATABASE_URL is not set" }, () => {
  let client: HttpTestClient;
  let fx: Fixture;
  let admin: string;
  let days: { d3: string; d2: string; d1: string; d0: string };
  let at: (date: string, hours: number, minutes?: number) => string;
  let cleanup: () => Promise<void>;

  const api = <T = any>(method: string, path: string, body?: unknown) =>
    client.request<T>(method, `/attendance-device${path}`, { body, cookie: admin });
  // The device endpoints answer with the bare result, not { data }.
  const sync = (path: string, body: object, secret = DEVICE_SECRET) =>
    client.request("POST", `/attendance${path}`, {
      body: { schoolSlug: fx.slug, ...body },
      headers: secret ? { "x-device-secret": secret } : {},
    });
  const summary = async () => (await api("GET", "/summary")).body.data;
  const punches = (params: Record<string, string | number | undefined>) =>
    api("GET", `/punches${query({ from: days.d3, to: days.d0, pageSize: 100, ...params })}`);
  const ownerOf = (row: { user?: { id: string } | null }) => row.user?.id ?? null;

  before(async () => {
    const nepalDate = (offsetDays: number) => toNepalDateString(new Date(Date.now() + offsetDays * DAY_MS));
    days = { d3: nepalDate(-3), d2: nepalDate(-2), d1: nepalDate(-1), d0: nepalDate(0) };
    at = (date, hours, minutes = 0) =>
      new Date(
        nepalDayStart(new Date(`${date}T00:00:00.000Z`)).getTime() + (hours * 60 + minutes) * 60_000
      ).toISOString();

    const slug = `device-test-${randomBytes(4).toString("hex")}`;
    const school = await provisionSchool({
      slug,
      schoolName: "Device Test School",
      principalFullname: "Principal",
      principalUsername: "principal",
      principalPassword: PASSWORD,
      principalPhone: "9800000001",
      features: { staff_attendance: true, attendance_management: true },
    });
    const secretHash = await hashDeviceSecret(DEVICE_SECRET);
    await runWithoutTenant(() =>
      prisma.school.update({ where: { id: school.id }, data: { attendanceDeviceSecretHash: secretHash } })
    );
    cleanup = () => runWithoutTenant(() => prisma.school.delete({ where: { id: school.id } })).then(() => undefined);

    const passwordHash = await bcrypt.hash(PASSWORD, 10);
    fx = await runWithSchool(school.id, async () => {
      const department = await prisma.department.create({ data: { name: "Science" } as never });
      const parent = await prisma.class.create({ data: { name: "Class 5", grade: "5", academicYear: "2082" } as never });
      const section = await prisma.class.create({
        data: { name: "A", grade: "5", academicYear: "2082", parentClass: parent.id } as never,
      });
      const staff = async (fullname: string, phone: string, username?: string) =>
        (
          await prisma.user.create({
            data: {
              fullname,
              phone,
              role: "teacher",
              departmentId: department.id,
              ...(username ? { username, password: passwordHash } : {}),
            } as never,
          })
        ).id;
      const student = async (fullname: string, phone: string, admissionNumber: string) => {
        const user = await prisma.user.create({ data: { fullname, phone, role: "student" } as never });
        await prisma.studentProfile.create({
          data: { userId: user.id, admissionNumber, classId: parent.id, sectionId: section.id, status: "ACTIVE" } as never,
        });
        return user.id;
      };
      return {
        slug,
        schoolId: school.id,
        departmentId: department.id,
        classId: parent.id,
        sectionId: section.id,
        ram: await staff("Ram Bahadur Thapa", "9811111111", "ramt"),
        sita: await staff("Sita Kumari Rai", "9811111112"),
        hari: await staff("Hari Prasad Sharma", "9811111113"),
        anil: await student("Anil Gurung", "9822222221", "ADM-001"),
        bina: await student("Bina Tamang", "9822222222", "ADM-002"),
        chetan: await student("Chetan Magar", "9822222223", "ADM-003"),
        dipa: await student("Dipa Shrestha", "9822222224", "ADM-004"),
      };
    });

    client = await HttpTestClient.start(app);
    admin = await client.login(slug, "principal", PASSWORD);
  });

  after(async () => {
    await client?.stop();
    await cleanup?.();
  });

  test("device sync stores every punch unlinked and skips repeats", async () => {
    const logs = PUNCHING_IDS.flatMap((biometricId) =>
      [days.d3, days.d2, days.d1].flatMap((date) => [9, 16].map((hour) => ({ biometricId, timestamp: at(date, hour) })))
    )
      .concat(["101", "201"].map((biometricId) => ({ biometricId, timestamp: at(days.d0, 9, 5) })))
      .map((log, index) => ({ ...log, deviceId: DEVICE_SERIAL, deviceLogIndex: index, verifyType: 1 }));

    assert.equal((await sync("/sync", { logs }, "")).status, 401);
    const first = await sync("/sync", { logs });
    assert.equal(first.status, 200);
    assert.equal(first.body.inserted, 44);
    assert.equal(first.body.unlinked, 44);
    assert.equal((await sync("/sync", { logs })).body.inserted, 0);

    const users = await sync("/sync/device-users", { deviceSerial: DEVICE_SERIAL, users: DEVICE_USERS });
    assert.equal(users.body.stored, DEVICE_USERS.length);
  });

  test("only people with device permissions can use the screen", async () => {
    const teacher = await client.login(fx.slug, "ramt", PASSWORD);
    assert.equal((await client.request("GET", "/attendance-device/summary", { cookie: teacher })).status, 403);
    const link = await client.request("POST", "/attendance-device/links", {
      cookie: teacher,
      body: { deviceUserId: "101", userId: fx.ram },
    });
    assert.equal(link.status, 403);
    assert.equal((await client.request("GET", "/attendance-device/summary")).status, 401);
  });

  test("summary and device IDs before any link", async () => {
    const before = await summary();
    assert.deepEqual(before.students, { linked: 0, unlinked: 4 });
    assert.deepEqual(before.staff, { linked: 0, unlinked: 4 }); // three teachers and the principal
    assert.equal(before.unknownDeviceIds, 7);
    assert.equal(before.punchesToday, 2);
    assert.equal(before.unlinkedPunches, 44);

    const ids = (await api("GET", `/ids${query({ pageSize: 50 })}`)).body.data;
    assert.deepEqual(
      ids.rows.map((row: { deviceUserId: string }) => row.deviceUserId),
      ["1", "101", "102", "103", "201", "202", "203", "999"]
    );
    const row101 = ids.rows.find((row: { deviceUserId: string }) => row.deviceUserId === "101");
    assert.equal(row101.suggestedUser.id, fx.ram);
    assert.equal(row101.unlinkedPunchCount, 7);

    const matches = (await api("GET", "/auto-match")).body.data as Array<{ deviceUserId: string }>;
    assert.ok(matches.length >= 5);
    assert.ok(!matches.some((match) => ["1", "999"].includes(match.deviceUserId)));
  });

  test("unlinked punches count for nobody until the ID is linked", async () => {
    const range = query({ startDate: days.d3, endDate: days.d1, userId: fx.ram });
    const before = (await client.request("GET", `/staff-attendance/range${range}`, { cookie: admin })).body.data;
    assert.equal(before.length, 3);
    assert.ok(before.every((row: { biometricCheckIn: string | null }) => !row.biometricCheckIn));

    const link = await api("POST", "/links", { deviceUserId: "101", userId: fx.ram });
    assert.equal(link.status, 200);
    assert.equal(link.body.data.punchesMoved, 7);

    const after = (await client.request("GET", `/staff-attendance/range${range}`, { cookie: admin })).body.data;
    assert.ok(after.every((row: { biometricCheckIn: string; biometricCheckOut: string }) => row.biometricCheckIn && row.biometricCheckOut));
    const today = (await client.request("GET", `/staff-attendance${query({ date: days.d0 })}`, { cookie: admin })).body.data;
    assert.ok(today.find((row: { userId: string }) => row.userId === fx.ram).biometricCheckIn);
  });

  test("link conflicts are refused", async () => {
    assert.equal((await api("POST", "/links", { deviceUserId: "101", userId: fx.sita })).status, 409);
    assert.equal((await api("POST", "/links", { deviceUserId: "105", userId: fx.ram })).status, 409);
    assert.equal((await api("POST", "/links", { deviceUserId: "", userId: fx.ram })).status, 400);
  });

  test("bulk link previews without writing, then applies only valid rows", async () => {
    const rows = [
      { deviceUserId: "102", userIdentifier: "9811111112" },
      { deviceUserId: "103", userIdentifier: "9811111113" },
      { deviceUserId: "101", userIdentifier: "9822222224" },
      { deviceUserId: "500", userIdentifier: "nobody-here" },
      { deviceUserId: "101", userIdentifier: "ramt" },
      { deviceUserId: "203", userIdentifier: "ADM-003" },
      { deviceUserId: "204", userIdentifier: "ADM-003" },
    ];
    const preview = (await api("POST", "/links/bulk", { rows })).body.data;
    assert.equal(preview.applied, false);
    assert.deepEqual(
      preview.rows.map((row: { status: string }) => row.status),
      ["ok", "ok", "conflict", "not_found", "unchanged", "conflict", "conflict"]
    );
    assert.equal((await summary()).staff.linked, 1);

    const applied = (await api("POST", "/links/bulk", { rows, confirm: true })).body.data;
    assert.equal(applied.changes.length, 2);
    assert.equal((await summary()).staff.linked, 3);
  });

  test("section grid saves all or nothing", async () => {
    const grid = (await api("GET", `/grid${query({ sectionId: fx.sectionId })}`)).body.data;
    assert.equal(grid.length, 4);

    const blocked = await api("POST", "/grid", {
      rows: [
        { userId: fx.anil, deviceUserId: "201" },
        { userId: fx.bina, deviceUserId: "202" },
        { userId: fx.chetan, deviceUserId: "101" },
      ],
      confirm: true,
    });
    assert.equal(blocked.status, 409);
    assert.equal((await summary()).students.linked, 0);

    const duplicate = await api("POST", "/grid", {
      rows: [
        { userId: fx.anil, deviceUserId: "201" },
        { userId: fx.bina, deviceUserId: "201" },
      ],
    });
    assert.ok(duplicate.body.data.conflicts.some((conflict: { reason: string }) => conflict.reason === "duplicate_id"));

    const saved = await api("POST", "/grid", {
      rows: [
        { userId: fx.anil, deviceUserId: "201" },
        { userId: fx.bina, deviceUserId: "202" },
        { userId: fx.chetan, deviceUserId: "203" },
        { userId: fx.dipa, deviceUserId: null },
      ],
      confirm: true,
    });
    assert.equal(saved.body.data.changes.length, 3);

    const range = query({ startDate: days.d3, endDate: days.d1, studentId: fx.anil });
    const anil = (await client.request("GET", `/student-attendance/range${range}`, { cookie: admin })).body.data;
    assert.equal(anil.length, 3);
    assert.ok(anil.every((row: { biometricCheckIn: string | null }) => row.biometricCheckIn));
  });

  test("moving an ID moves only the punches from the chosen date", async () => {
    const moved = await api("PATCH", `/links/${fx.chetan}`, { newUserId: fx.dipa, reassignFrom: days.d2 });
    assert.equal(moved.status, 200);

    const rows = (await punches({ deviceUserId: "203" })).body.data.rows as Array<{ timestamp: string; user: { id: string } }>;
    const cutoff = at(days.d2, 0);
    assert.deepEqual(rows.filter((row) => row.timestamp < cutoff).map(ownerOf), [fx.chetan, fx.chetan]);
    assert.deepEqual(rows.filter((row) => row.timestamp >= cutoff).map(ownerOf), Array(4).fill(fx.dipa));
  });

  test("changing a person's own ID keeps their old punches", async () => {
    assert.equal((await api("PATCH", `/links/${fx.anil}`, { deviceUserId: "211" })).status, 200);
    const rows = (await punches({ deviceUserId: "201" })).body.data.rows;
    assert.equal(rows.length, 7);
    assert.ok(rows.every((row: { user: { id: string } }) => ownerOf(row) === fx.anil));
  });

  test("unlinking returns the punches to unlinked", async () => {
    assert.equal((await api("DELETE", `/links/${fx.bina}`)).status, 200);
    assert.equal((await punches({ deviceUserId: "202", linked: "unlinked" })).body.data.total, 6);
    assert.equal((await api("DELETE", `/links/${fx.bina}`)).status, 400);
  });

  test("bulk unlink previews, then unlinks only the chosen people", async () => {
    const preview = (await api("POST", "/links/bulk-unlink", { departmentId: fx.departmentId })).body.data;
    assert.equal(preview.applied, false);
    assert.equal(preview.count, 3);

    const applied = (await api("POST", "/links/bulk-unlink", { userIds: [fx.hari], confirm: true })).body.data;
    assert.equal(applied.count, 1);
  });

  test("punch list filters, search and paging", async () => {
    assert.equal((await punches({ linked: "unlinked" })).body.data.total, 18);
    const section = (await punches({ type: "student", sectionId: fx.sectionId })).body.data.rows;
    assert.ok(section.every((row: { user: { id: string } }) => [fx.anil, fx.chetan, fx.dipa].includes(ownerOf(row)!)));
    assert.equal((await punches({ search: "ram" })).body.data.total, 7);
    assert.equal((await punches({ from: days.d0, to: days.d0 })).body.data.total, 2);

    const page = (await punches({ page: 2, pageSize: 5 })).body.data;
    assert.equal(page.page, 2);
    assert.equal(page.rows.length, 5);
    assert.equal((await punches({ pageSize: 500 })).status, 400);
  });

  test("punch export is a BOM-prefixed CSV in Nepal time with formulas neutralised", async () => {
    const csv = (await api("GET", `/punches/export${query({ linked: "unlinked", from: days.d3, to: days.d0 })}`)).text;
    assert.ok(csv.startsWith("﻿Time (Nepal),"));
    const lines = csv.trim().split("\r\n");
    assert.equal(lines.length, 19);
    assert.ok(lines.includes(`${days.d1} 16:00:00,,999,"'=HYPERLINK(""x"")",${DEVICE_SERIAL},,,,,1`));
  });

  test("unlinked people lists, export and search", async () => {
    const students = (await api("GET", `/unlinked-users${query({ type: "student" })}`)).body.data;
    assert.deepEqual(new Set(students.rows.map((row: { id: string }) => row.id)), new Set([fx.bina, fx.chetan]));

    const staff = (await api("GET", `/unlinked-users${query({ type: "staff", departmentId: fx.departmentId })}`)).body.data;
    assert.deepEqual(staff.rows.map((row: { id: string }) => row.id), [fx.hari]);

    assert.ok((await api("GET", `/unlinked-users/export${query({ type: "student" })}`)).text.includes("Bina Tamang"));
    const byName = (await api("GET", `/people${query({ search: "sita" })}`)).body.data;
    assert.ok(byName.some((person: { id: string }) => person.id === fx.sita));
    const byAdmission = (await api("GET", `/people${query({ search: "ADM-002" })}`)).body.data;
    assert.ok(byAdmission.some((person: { id: string }) => person.id === fx.bina));
  });

  test("other attendance log readers work with unlinked punches", async () => {
    const paths = [
      `/attendance/logs${query({ startDate: days.d3, endDate: days.d0 })}`,
      `/student-attendance${query({ date: days.d1, classId: fx.classId })}`,
      `/staff-attendance${query({ date: days.d1 })}`,
      "/dashboard/stats",
    ];
    for (const path of paths) {
      assert.equal((await client.request("GET", path, { cookie: admin })).status, 200, path);
    }
  });
});
