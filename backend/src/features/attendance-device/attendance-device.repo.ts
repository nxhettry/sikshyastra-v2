import { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";
import { resolveUserRoleValues } from "../user/user.repo";
import { PersonScope, PersonType } from "./attendance-device.dto";

export type Tx = Prisma.TransactionClient;

// The tenant-scoped client exposes the same model delegates as a transaction client.
const defaultDb = prisma as unknown as Tx;

export const TX_OPTIONS = { timeout: 60_000, maxWait: 10_000 };

export const runInTransaction = <T>(fn: (tx: Tx) => Promise<T>) =>
  (prisma as unknown as { $transaction: (fn: (tx: Tx) => Promise<T>, options: typeof TX_OPTIONS) => Promise<T> })
    .$transaction(fn, TX_OPTIONS);

export const personSelect = {
  id: true,
  fullname: true,
  username: true,
  phone: true,
  role: true,
  biometricId: true,
  isActive: true,
  departmentId: true,
  department: { select: { id: true, name: true } },
  studentProfile: {
    select: { admissionNumber: true, rollNumber: true, classId: true, sectionId: true, photoUrl: true, status: true },
  },
} satisfies Prisma.UserSelect;

export type PersonRecord = Prisma.UserGetPayload<{ select: typeof personSelect }>;

export interface PersonView {
  id: string;
  fullname: string;
  role: string;
  type: PersonType;
  isActive: boolean;
  biometricId: string | null;
  admissionNumber: string | null;
  rollNumber: string | null;
  username: string | null;
  photoUrl: string | null;
  className: string | null;
  sectionName: string | null;
  departmentName: string | null;
}

export type AuditRow = Omit<Prisma.AttendanceAuditLogCreateManyInput, "schoolId">;

export interface LinkTransition {
  deviceUserId: string;
  /** Previous holder whose punches move; null when they keep them. */
  fromUserId: string | null;
  toUserId: string | null;
  /** Only punches from this instant move off the previous holder; null moves all. */
  since: Date | null;
}

export interface UserLinkChange {
  userId: string;
  before: string | null;
  after: string | null;
}

const lower = (values: string[]) => new Set(values.map((value) => value.toLowerCase()));

/** Role values in the database that count as student / non-staff. */
export const resolveRoleSets = async () => {
  const [student, parent] = await Promise.all([
    resolveUserRoleValues(["student"], { allowMissing: true }),
    resolveUserRoleValues(["parent"], { allowMissing: true }),
  ]);
  return { student, parent, nonStaff: [...student, ...parent], studentLower: lower(student) };
};

export type RoleSets = Awaited<ReturnType<typeof resolveRoleSets>>;

/**
 * User filter for a person scope. Students are active users with an active
 * student profile; staff are every role except student and parent.
 */
export const buildPersonWhere = async (
  scope: Partial<PersonScope>,
  roles: RoleSets,
  options: { activeOnly?: boolean } = {}
): Promise<Prisma.UserWhereInput> => {
  const and: Prisma.UserWhereInput[] = [];
  if (options.activeOnly ?? true) and.push({ isActive: true });

  const type = scope.type ?? (scope.classId || scope.sectionId ? "student" : scope.departmentId ? "staff" : undefined);
  if (type === "student") {
    and.push({ role: { in: roles.student } });
    if (options.activeOnly ?? true) and.push({ studentProfile: { is: { status: "ACTIVE" } } });
  } else if (type === "staff") {
    and.push({ role: { notIn: roles.nonStaff } });
  } else {
    and.push({ role: { notIn: roles.parent } });
  }

  if (scope.role) {
    const [role] = await resolveUserRoleValues([scope.role], { allowMissing: true });
    and.push({ role: role ?? scope.role });
  }
  if (scope.classId) and.push({ studentProfile: { is: { classId: scope.classId } } });
  if (scope.sectionId) and.push({ studentProfile: { is: { sectionId: scope.sectionId } } });
  if (scope.departmentId) and.push({ departmentId: scope.departmentId });
  if (scope.search) {
    const search = scope.search;
    and.push({
      OR: [
        { fullname: { contains: search, mode: "insensitive" } },
        { username: { contains: search, mode: "insensitive" } },
        { phone: { contains: search } },
        { biometricId: search },
        { studentProfile: { is: { admissionNumber: { contains: search, mode: "insensitive" } } } },
      ],
    });
  }
  return { AND: and };
};

class AttendanceDeviceRepository {
  async toPersonViews(records: PersonRecord[], roles: RoleSets, db: Tx = defaultDb): Promise<PersonView[]> {
    const classIds = [
      ...new Set(
        records.flatMap((record) =>
          [record.studentProfile?.classId, record.studentProfile?.sectionId].filter((id): id is string => Boolean(id))
        )
      ),
    ];
    const classes = classIds.length
      ? await db.class.findMany({ where: { id: { in: classIds } }, select: { id: true, name: true } })
      : [];
    const className = new Map(classes.map((item) => [item.id, item.name]));

    return records.map((record) => {
      const profile = record.studentProfile;
      const isStudent = roles.studentLower.has(record.role.toLowerCase());
      return {
        id: record.id,
        fullname: record.fullname,
        role: record.role,
        type: isStudent ? "student" : "staff",
        isActive: record.isActive,
        biometricId: record.biometricId,
        admissionNumber: profile?.admissionNumber ?? null,
        rollNumber: profile?.rollNumber ?? null,
        username: record.username,
        photoUrl: profile?.photoUrl ?? null,
        className: profile?.classId ? className.get(profile.classId) ?? null : null,
        sectionName: profile?.sectionId ? className.get(profile.sectionId) ?? null : null,
        departmentName: record.department?.name ?? null,
      };
    });
  }

  findPeople(where: Prisma.UserWhereInput, options: { skip?: number; take?: number } = {}, db: Tx = defaultDb) {
    return db.user.findMany({
      where,
      select: personSelect,
      orderBy: [{ fullname: "asc" }, { id: "asc" }],
      ...options,
    });
  }

  countPeople(where: Prisma.UserWhereInput, db: Tx = defaultDb) {
    return db.user.count({ where });
  }

  findUsersByIds(ids: string[], db: Tx = defaultDb) {
    if (ids.length === 0) return Promise.resolve([] as PersonRecord[]);
    return db.user.findMany({ where: { id: { in: ids } }, select: personSelect });
  }

  findUsersByBiometricIds(ids: string[], db: Tx = defaultDb) {
    if (ids.length === 0) return Promise.resolve([] as PersonRecord[]);
    return db.user.findMany({ where: { biometricId: { in: ids } }, select: personSelect });
  }

  /** Users matching any identifier by admission number, username or phone. */
  async findUsersByIdentifiers(identifiers: string[], db: Tx = defaultDb) {
    if (identifiers.length === 0) return [] as PersonRecord[];
    return db.user.findMany({
      where: {
        OR: [
          { username: { in: identifiers } },
          { phone: { in: identifiers } },
          { studentProfile: { is: { admissionNumber: { in: identifiers } } } },
        ],
      },
      select: personSelect,
    });
  }

  findDeviceUsers(where: Prisma.BiometricDeviceUserWhereInput = {}, db: Tx = defaultDb) {
    return db.biometricDeviceUser.findMany({
      where,
      select: { deviceSerial: true, deviceUserId: true, name: true, cardNumber: true, isDeviceAdmin: true, lastSeenAt: true },
      orderBy: [{ deviceSerial: "asc" }, { deviceUserId: "asc" }],
    });
  }

  /** Punch count and first/last punch per device ID. */
  punchStatsById(where: Prisma.AttendanceLogWhereInput = {}, db: Tx = defaultDb) {
    return db.attendanceLog.groupBy({
      by: ["biometricId"],
      where,
      _count: { _all: true },
      _min: { timestamp: true },
      _max: { timestamp: true },
    });
  }

  punchDevicesById(where: Prisma.AttendanceLogWhereInput = {}, db: Tx = defaultDb) {
    return db.attendanceLog.groupBy({ by: ["biometricId", "deviceId"], where });
  }

  findPunches(
    where: Prisma.AttendanceLogWhereInput,
    options: { skip?: number; take: number; sort: "asc" | "desc"; cursor?: string },
    db: Tx = defaultDb
  ) {
    return db.attendanceLog.findMany({
      where,
      orderBy: [{ timestamp: options.sort }, { id: options.sort }],
      skip: options.cursor ? 1 : options.skip,
      take: options.take,
      ...(options.cursor ? { cursor: { id: options.cursor } } : {}),
      select: {
        id: true,
        timestamp: true,
        deviceTime: true,
        clockSkewMs: true,
        biometricId: true,
        deviceId: true,
        punchState: true,
        verifyType: true,
        createdAt: true,
        user: { select: personSelect },
      },
    });
  }

  countPunches(where: Prisma.AttendanceLogWhereInput, db: Tx = defaultDb) {
    return db.attendanceLog.count({ where });
  }

  async lastPunchPerDevice(db: Tx = defaultDb) {
    return db.attendanceLog.groupBy({
      by: ["deviceId"],
      _max: { timestamp: true, createdAt: true },
      _count: { _all: true },
    });
  }

  async lastSyncAt(db: Tx = defaultDb) {
    const result = await db.attendanceLog.aggregate({ _max: { createdAt: true } });
    return result._max.createdAt;
  }

  /**
   * Clears every changing user's biometricId before setting the new ones, so
   * swaps don't trip the unique index, then moves the punches.
   * Returns the number of punches moved per transition, in order.
   */
  async applyLinkChanges(tx: Tx, userChanges: UserLinkChange[], transitions: LinkTransition[]) {
    const changing = userChanges.filter((change) => change.before !== change.after);
    const clearIds = changing.filter((change) => change.before !== null).map((change) => change.userId);
    if (clearIds.length) {
      await tx.user.updateMany({ where: { id: { in: clearIds } }, data: { biometricId: null } });
    }
    for (const change of changing) {
      if (change.after !== null) {
        await tx.user.update({ where: { id: change.userId }, data: { biometricId: change.after } });
      }
    }

    const moved: number[] = [];
    for (const { deviceUserId, fromUserId, toUserId, since } of transitions) {
      let count = 0;
      if (fromUserId) {
        const result = await tx.attendanceLog.updateMany({
          where: { biometricId: deviceUserId, userId: fromUserId, ...(since ? { timestamp: { gte: since } } : {}) },
          data: { userId: toUserId },
        });
        count += result.count;
      }
      if (toUserId) {
        const result = await tx.attendanceLog.updateMany({
          where: { biometricId: deviceUserId, userId: null },
          data: { userId: toUserId },
        });
        count += result.count;
      }
      moved.push(count);
    }
    return moved;
  }

  deviceUserCountsBySerial(db: Tx = defaultDb) {
    return db.biometricDeviceUser.groupBy({
      by: ["deviceSerial"],
      _count: { _all: true },
      _max: { lastSeenAt: true },
    });
  }

  // schoolId is stamped by the tenant-scoping extension.
  writeAudit(tx: Tx, rows: AuditRow[]) {
    if (rows.length === 0) return Promise.resolve({ count: 0 });
    return tx.attendanceAuditLog.createMany({ data: rows as Prisma.AttendanceAuditLogCreateManyInput[] });
  }
}

export const attendanceDeviceRepository = new AttendanceDeviceRepository();
