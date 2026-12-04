import { Prisma } from "@prisma/client";
import { nepalDayStart, nepalToday, toNepalDateString } from "../../lib/nepal-time";
import {
  AutoMatchQuery,
  BulkLinkDto,
  BulkUnlinkDto,
  CreateLinkDto,
  GridQuery,
  GridSaveDto,
  ListDeviceIdsQuery,
  ListPunchesQuery,
  ListUnlinkedUsersQuery,
  MAX_RANGE_DAYS,
  PersonScope,
  PunchFilters,
  SearchPeopleQuery,
  UpdateLinkDto,
} from "./attendance-device.dto";
import {
  attendanceDeviceRepository as repo,
  buildPersonWhere,
  PersonRecord,
  PersonView,
  resolveRoleSets,
  AuditRow,
  RoleSets,
  runInTransaction,
  Tx,
} from "./attendance-device.repo";
import { DesiredLink, LinkConflict, LinkPlan, planLinks } from "./link-plan";
import { matchUniquePairs } from "./name-match";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const DAY_MS = 86_400_000;
export const EXPORT_ROW_CAP = 50_000;
const EXPORT_BATCH = 2_000;
const AUDIT_SCOPE = "device_link";

type ReassignFrom = "all" | string | undefined;

const parseDateOnly = (value: string) => new Date(`${value}T00:00:00.000Z`);

const toSince = (value: ReassignFrom, fallback: "all" | "today"): Date | null => {
  const resolved = value ?? fallback;
  if (resolved === "all") return null;
  return nepalDayStart(resolved === "today" ? nepalToday() : parseDateOnly(resolved));
};

const resolveRange = (from?: string, to?: string) => {
  const today = toNepalDateString(new Date());
  const toDate = parseDateOnly(to ?? today);
  const fromDate = parseDateOnly(from ?? to ?? today);
  if (fromDate > toDate) throw createServiceError("'from' must be on or before 'to'", 400);
  if ((toDate.getTime() - fromDate.getTime()) / DAY_MS + 1 > MAX_RANGE_DAYS) {
    throw createServiceError(`Date range cannot exceed ${MAX_RANGE_DAYS} days`, 400);
  }
  return { gte: nepalDayStart(fromDate), lt: nepalDayStart(new Date(toDate.getTime() + DAY_MS)) };
};

const hasPersonScope = (scope: Partial<PersonScope>) =>
  Boolean(scope.type || scope.role || scope.classId || scope.sectionId || scope.departmentId);

const compareDeviceIds = (a: string, b: string) => {
  const numA = Number(a);
  const numB = Number(b);
  if (Number.isFinite(numA) && Number.isFinite(numB) && numA !== numB) return numA - numB;
  return a.localeCompare(b, undefined, { numeric: true });
};

const paginate = <T>(items: T[], page: number, pageSize: number) => ({
  rows: items.slice((page - 1) * pageSize, page * pageSize),
  total: items.length,
  page,
  pageSize,
});

const describeConflict = (conflict: LinkConflict, names: Map<string, string>) => {
  switch (conflict.reason) {
    case "id_taken":
      return `Device ID ${conflict.deviceUserId} is already linked to ${names.get(conflict.heldByUserId!) ?? "another person"}`;
    case "duplicate_id":
      return `Device ID ${conflict.deviceUserId} is given to more than one person`;
    case "duplicate_user":
      return "This person appears more than once";
  }
};

/** Device name per ID, preferring the name on the given device. */
class DeviceNames {
  private readonly bySerial = new Map<string, string>();
  private readonly byId = new Map<string, string>();

  constructor(users: Array<{ deviceSerial: string; deviceUserId: string; name: string | null }>) {
    for (const user of users) {
      if (!user.name) continue;
      this.bySerial.set(`${user.deviceSerial}|${user.deviceUserId}`, user.name);
      if (!this.byId.has(user.deviceUserId)) this.byId.set(user.deviceUserId, user.name);
    }
  }

  get(deviceUserId: string, deviceSerial?: string | null) {
    return (deviceSerial && this.bySerial.get(`${deviceSerial}|${deviceUserId}`)) || this.byId.get(deviceUserId) || null;
  }
}

class AttendanceDeviceService {
  // ---------- Punches ----------

  private async buildPunchWhere(filters: PunchFilters, roles: RoleSets): Promise<Prisma.AttendanceLogWhereInput> {
    const and: Prisma.AttendanceLogWhereInput[] = [{ timestamp: resolveRange(filters.from, filters.to) }];

    if (filters.deviceSerial) and.push({ deviceId: filters.deviceSerial });
    if (filters.linked === "linked") and.push({ userId: { not: null } });
    if (filters.linked === "unlinked") and.push({ userId: null });
    if (filters.deviceUserId) and.push({ biometricId: filters.deviceUserId });
    if (filters.userId) and.push({ userId: filters.userId });

    const { search, ...scope } = filters;
    if (hasPersonScope(scope)) {
      and.push({ user: { is: await buildPersonWhere(scope, roles, { activeOnly: false }) } });
    }

    if (search) {
      const named = await repo.findDeviceUsers({ name: { contains: search, mode: "insensitive" } });
      and.push({
        OR: [
          { biometricId: search },
          ...(named.length ? [{ biometricId: { in: [...new Set(named.map((user) => user.deviceUserId))] } }] : []),
          { user: { is: { fullname: { contains: search, mode: "insensitive" } } } },
        ],
      });
    }
    return { AND: and };
  }

  private async toPunchRows(punches: Awaited<ReturnType<typeof repo.findPunches>>, roles: RoleSets) {
    const ids = [...new Set(punches.map((punch) => punch.biometricId))];
    const [deviceUsers, people] = await Promise.all([
      ids.length ? repo.findDeviceUsers({ deviceUserId: { in: ids } }) : Promise.resolve([]),
      repo.toPersonViews(
        punches.map((punch) => punch.user).filter((user): user is PersonRecord => user !== null),
        roles
      ),
    ]);
    const names = new DeviceNames(deviceUsers);
    const personById = new Map(people.map((person) => [person.id, person]));

    return punches.map((punch) => ({
      id: punch.id,
      timestamp: punch.timestamp,
      deviceTime: punch.deviceTime,
      clockSkewMs: punch.clockSkewMs,
      deviceUserId: punch.biometricId,
      deviceName: names.get(punch.biometricId, punch.deviceId),
      deviceSerial: punch.deviceId,
      punchState: punch.punchState,
      verifyType: punch.verifyType,
      user: punch.user ? personById.get(punch.user.id) ?? null : null,
    }));
  }

  async listPunches(query: ListPunchesQuery) {
    const roles = await resolveRoleSets();
    const where = await this.buildPunchWhere(query, roles);
    const [punches, total] = await runInTransaction((tx) =>
      Promise.all([
        repo.findPunches(where, { skip: (query.page - 1) * query.pageSize, take: query.pageSize, sort: query.sort }, tx),
        repo.countPunches(where, tx),
      ])
    );
    return { rows: await this.toPunchRows(punches, roles), total, page: query.page, pageSize: query.pageSize };
  }

  async *exportPunches(filters: PunchFilters) {
    const roles = await resolveRoleSets();
    const where = await this.buildPunchWhere(filters, roles);
    let cursor: string | undefined;
    let sent = 0;
    while (sent < EXPORT_ROW_CAP) {
      const take = Math.min(EXPORT_BATCH, EXPORT_ROW_CAP - sent);
      const punches = await repo.findPunches(where, { take, sort: filters.sort, cursor });
      if (punches.length === 0) return;
      yield await this.toPunchRows(punches, roles);
      sent += punches.length;
      if (punches.length < take) return;
      cursor = punches[punches.length - 1].id;
    }
  }

  // ---------- Device IDs ----------

  async listDeviceIds(query: ListDeviceIdsQuery) {
    const roles = await resolveRoleSets();
    const [stats, unlinkedStats, devicePairs, deviceUsers] = await Promise.all([
      repo.punchStatsById(),
      repo.punchStatsById({ userId: null }),
      repo.punchDevicesById(),
      repo.findDeviceUsers(),
    ]);

    const devicesById = new Map<string, Set<string>>();
    const addDevice = (id: string, serial: string | null) => {
      if (!devicesById.has(id)) devicesById.set(id, new Set());
      if (serial) devicesById.get(id)!.add(serial);
    };
    devicePairs.forEach((pair) => addDevice(pair.biometricId, pair.deviceId));
    deviceUsers.forEach((user) => addDevice(user.deviceUserId, user.deviceSerial));

    const allIds = [...devicesById.keys()];
    const holders = await repo.findUsersByBiometricIds(allIds);
    const holderViews = await repo.toPersonViews(holders, roles);
    const holderById = new Map(holderViews.map((person) => [person.biometricId!, person]));
    const names = new DeviceNames(deviceUsers);
    const statById = new Map(stats.map((stat) => [stat.biometricId, stat]));
    const unlinkedById = new Map(unlinkedStats.map((stat) => [stat.biometricId, stat._count._all]));

    const search = query.search?.toLowerCase();
    const rows = allIds
      .map((deviceUserId) => {
        const stat = statById.get(deviceUserId);
        return {
          deviceUserId,
          deviceName: names.get(deviceUserId),
          devices: [...devicesById.get(deviceUserId)!].sort(),
          punchCount: stat?._count._all ?? 0,
          unlinkedPunchCount: unlinkedById.get(deviceUserId) ?? 0,
          firstPunchAt: stat?._min.timestamp ?? null,
          lastPunchAt: stat?._max.timestamp ?? null,
          linkedUser: holderById.get(deviceUserId) ?? null,
          suggestedUser: null as PersonView | null,
        };
      })
      .filter((row) => {
        if (query.deviceSerial && !row.devices.includes(query.deviceSerial)) return false;
        if (query.linked === "linked" && !row.linkedUser) return false;
        if (query.linked === "unlinked" && row.linkedUser) return false;
        if (!search) return true;
        return (
          row.deviceUserId.toLowerCase().startsWith(search) ||
          Boolean(row.deviceName?.toLowerCase().includes(search)) ||
          Boolean(row.linkedUser?.fullname.toLowerCase().includes(search))
        );
      })
      .sort((a, b) => compareDeviceIds(a.deviceUserId, b.deviceUserId));

    const result = paginate(rows, query.page, query.pageSize);
    const needSuggestions = result.rows.filter((row) => !row.linkedUser && row.deviceName);
    if (needSuggestions.length) {
      const suggestions = await this.suggestForUnlinkedIds(allIds.filter((id) => !holderById.has(id)), names, roles);
      for (const row of needSuggestions) row.suggestedUser = suggestions.get(row.deviceUserId) ?? null;
    }
    return result;
  }

  /** One unambiguous unlinked person per unlinked device ID, matched by name. */
  private async suggestForUnlinkedIds(ids: string[], names: DeviceNames, roles: RoleSets, scope: Partial<PersonScope> = {}) {
    const deviceUsers = ids.map((deviceUserId) => ({ deviceUserId, name: names.get(deviceUserId) })).filter((user) => user.name);
    if (deviceUsers.length === 0) return new Map<string, PersonView>();

    const where = await buildPersonWhere(scope, roles);
    const candidates = await repo.findPeople({ AND: [where, { biometricId: null }] });
    const pairs = matchUniquePairs(deviceUsers, candidates);
    const views = await repo.toPersonViews(pairs.map((pair) => pair.candidate), roles);
    const viewById = new Map(views.map((view) => [view.id, view]));
    return new Map(pairs.map((pair) => [pair.deviceUser.deviceUserId, viewById.get(pair.candidate.id)!]));
  }

  async autoMatch(query: AutoMatchQuery) {
    const roles = await resolveRoleSets();
    const deviceUsers = await repo.findDeviceUsers();
    const ids = [...new Set(deviceUsers.map((user) => user.deviceUserId))];
    const holders = await repo.findUsersByBiometricIds(ids);
    const held = new Set(holders.map((holder) => holder.biometricId));
    const names = new DeviceNames(deviceUsers);
    const suggestions = await this.suggestForUnlinkedIds(ids.filter((id) => !held.has(id)), names, roles, query);
    const unlinkedStats = await repo.punchStatsById({ userId: null, biometricId: { in: [...suggestions.keys()] } });
    const unlinkedById = new Map(unlinkedStats.map((stat) => [stat.biometricId, stat._count._all]));

    return [...suggestions]
      .map(([deviceUserId, user]) => ({
        deviceUserId,
        deviceName: names.get(deviceUserId),
        unlinkedPunchCount: unlinkedById.get(deviceUserId) ?? 0,
        user,
      }))
      .sort((a, b) => compareDeviceIds(a.deviceUserId, b.deviceUserId));
  }

  // ---------- Linking ----------

  private async plan(tx: Tx, desired: DesiredLink[], moveSince: Date | null) {
    const userIds = [...new Set(desired.map((row) => row.userId))];
    const users = await repo.findUsersByIds(userIds, tx);
    const found = new Set(users.map((user) => user.id));
    const missing = userIds.filter((id) => !found.has(id));
    if (missing.length) throw createServiceError("Person not found", 404, { userIds: missing });

    const targetIds = [...new Set(desired.map((row) => row.deviceUserId).filter((id): id is string => Boolean(id)))];
    const holders = await repo.findUsersByBiometricIds(targetIds, tx);
    const plan = planLinks({
      desired,
      currentIdByUser: new Map(users.map((user) => [user.id, user.biometricId])),
      holderById: new Map(holders.map((holder) => [holder.biometricId!, holder.id])),
      moveSince,
    });
    const names = new Map([...users, ...holders].map((user) => [user.id, user.fullname]));
    return { plan, names };
  }

  private async apply(tx: Tx, plan: LinkPlan, actorUserId: string, reason?: string) {
    const moved = await repo.applyLinkChanges(tx, plan.userChanges, plan.transitions);
    const movedById = new Map<string, number>();
    plan.transitions.forEach((transition, index) =>
      movedById.set(transition.deviceUserId, (movedById.get(transition.deviceUserId) ?? 0) + moved[index])
    );

    const audit: AuditRow[] = [];
    for (const change of plan.userChanges) {
      if (change.before === change.after) continue;
      audit.push({
        scope: AUDIT_SCOPE,
        subjectUserId: change.userId,
        action: change.before === null ? "LINK_CREATE" : change.after === null ? "LINK_DELETE" : "LINK_CHANGE",
        before: { deviceUserId: change.before },
        after: { deviceUserId: change.after },
        reason: reason ?? null,
        actorUserId,
      });
    }
    plan.transitions.forEach((transition, index) => {
      if (!transition.fromUserId || !transition.toUserId || moved[index] === 0) return;
      audit.push({
        scope: AUDIT_SCOPE,
        subjectUserId: transition.toUserId,
        action: "PUNCHES_REASSIGN",
        before: { userId: transition.fromUserId },
        after: {
          userId: transition.toUserId,
          deviceUserId: transition.deviceUserId,
          punches: moved[index],
          since: transition.since?.toISOString() ?? "all",
        },
        reason: reason ?? null,
        actorUserId,
      });
    });
    await repo.writeAudit(tx, audit);

    return plan.userChanges
      .filter((change) => change.before !== change.after)
      .map((change) => ({
        ...change,
        punchesMoved: movedById.get((change.after ?? change.before)!) ?? 0,
      }));
  }

  /** Runs a link change in one transaction; any conflict rejects the whole change with 409. */
  private async linkAll(desired: DesiredLink[], moveSince: Date | null, actorUserId: string) {
    try {
      return await runInTransaction(async (tx) => {
        const { plan, names } = await this.plan(tx, desired, moveSince);
        if (plan.conflicts.length) {
          const conflicts = plan.conflicts.map((conflict) => ({ ...conflict, message: describeConflict(conflict, names) }));
          throw createServiceError(conflicts[0].message, 409, conflicts);
        }
        return this.apply(tx, plan, actorUserId);
      });
    } catch (error) {
      if ((error as { code?: string }).code === "P2002") {
        throw createServiceError("That device ID was just linked by someone else. Refresh and try again.", 409);
      }
      throw error;
    }
  }

  async createLink(dto: CreateLinkDto, actorUserId: string) {
    const [user] = await repo.findUsersByIds([dto.userId]);
    if (!user) throw createServiceError("Person not found", 404);
    if (user.biometricId) {
      throw createServiceError(`${user.fullname} is already linked to device ID ${user.biometricId}`, 409);
    }
    const [change] = await this.linkAll([{ userId: dto.userId, deviceUserId: dto.deviceUserId }], null, actorUserId);
    return change;
  }

  async updateLink(userId: string, dto: UpdateLinkDto, actorUserId: string) {
    const [user] = await repo.findUsersByIds([userId]);
    if (!user) throw createServiceError("Person not found", 404);

    if (dto.deviceUserId) {
      return this.linkAll([{ userId, deviceUserId: dto.deviceUserId }], toSince(dto.reassignFrom, "all"), actorUserId);
    }

    if (!user.biometricId) throw createServiceError(`${user.fullname} has no device ID to move`, 400);
    if (dto.newUserId === userId) throw createServiceError("Pick a different person", 400);
    const [target] = await repo.findUsersByIds([dto.newUserId!]);
    if (!target) throw createServiceError("Person not found", 404);
    if (target.biometricId) {
      throw createServiceError(`${target.fullname} is already linked to device ID ${target.biometricId}`, 409);
    }
    return this.linkAll(
      [
        { userId, deviceUserId: null },
        { userId: dto.newUserId!, deviceUserId: user.biometricId },
      ],
      toSince(dto.reassignFrom, "today"),
      actorUserId
    );
  }

  async deleteLink(userId: string, actorUserId: string) {
    const [user] = await repo.findUsersByIds([userId]);
    if (!user) throw createServiceError("Person not found", 404);
    if (!user.biometricId) throw createServiceError(`${user.fullname} is not linked to a device ID`, 400);
    const [change] = await this.linkAll([{ userId, deviceUserId: null }], null, actorUserId);
    return change;
  }

  async bulkLink(dto: BulkLinkDto, actorUserId: string) {
    const identifiers = [...new Set(dto.rows.filter((row) => !row.userId).map((row) => row.userIdentifier!))];
    const [byIdentifier, byId] = await Promise.all([
      repo.findUsersByIdentifiers(identifiers),
      repo.findUsersByIds([...new Set(dto.rows.map((row) => row.userId).filter((id): id is string => Boolean(id)))]),
    ]);
    const idMap = new Map(byId.map((user) => [user.id, user]));
    const matchesFor = (identifier: string) =>
      byIdentifier.filter(
        (user) =>
          user.username === identifier || user.phone === identifier || user.studentProfile?.admissionNumber === identifier
      );

    const deviceIds = [...new Set(dto.rows.map((row) => row.deviceUserId))];
    const holders = await repo.findUsersByBiometricIds(deviceIds);
    const holderById = new Map(holders.map((holder) => [holder.biometricId!, holder]));
    const unlinkedStats = await repo.punchStatsById({ userId: null, biometricId: { in: deviceIds } });
    const unlinkedById = new Map(unlinkedStats.map((stat) => [stat.biometricId, stat._count._all]));

    const idCount = new Map<string, number>();
    const userCount = new Map<string, number>();
    const resolved = dto.rows.map((row) => {
      if (row.userId) return { row, user: idMap.get(row.userId) ?? null, ambiguous: false };
      const matches = matchesFor(row.userIdentifier!);
      return { row, user: matches.length === 1 ? matches[0] : null, ambiguous: matches.length > 1 };
    });
    for (const { row, user } of resolved) {
      idCount.set(row.deviceUserId, (idCount.get(row.deviceUserId) ?? 0) + 1);
      if (user) userCount.set(user.id, (userCount.get(user.id) ?? 0) + 1);
    }

    const preview = resolved.map(({ row, user, ambiguous }, index) => {
      const base = {
        row: index + 1,
        deviceUserId: row.deviceUserId,
        userIdentifier: row.userIdentifier ?? null,
        userId: user?.id ?? null,
        fullname: user?.fullname ?? null,
        punchesToAttach: unlinkedById.get(row.deviceUserId) ?? 0,
      };
      const holder = holderById.get(row.deviceUserId);
      if (ambiguous) return { ...base, status: "not_found" as const, message: "More than one person matches this identifier" };
      if (!user) return { ...base, status: "not_found" as const, message: "No person matches this identifier" };
      if (holder?.id === user.id) return { ...base, status: "unchanged" as const, message: "Already linked" };
      if (holder) return { ...base, status: "conflict" as const, message: `Device ID is linked to ${holder.fullname}` };
      if ((idCount.get(row.deviceUserId) ?? 0) > 1) {
        return { ...base, status: "conflict" as const, message: "Device ID appears more than once in the file" };
      }
      if ((userCount.get(user.id) ?? 0) > 1) {
        return { ...base, status: "conflict" as const, message: "Person appears more than once in the file" };
      }
      if (user.biometricId) {
        return { ...base, status: "conflict" as const, message: `${user.fullname} is linked to device ID ${user.biometricId}` };
      }
      return { ...base, status: "ok" as const, message: null };
    });

    const summary = {
      ok: preview.filter((row) => row.status === "ok").length,
      unchanged: preview.filter((row) => row.status === "unchanged").length,
      conflict: preview.filter((row) => row.status === "conflict").length,
      notFound: preview.filter((row) => row.status === "not_found").length,
    };
    if (!dto.confirm || summary.ok === 0) return { applied: false, summary, rows: preview };

    const desired = preview
      .filter((row) => row.status === "ok")
      .map((row) => ({ userId: row.userId!, deviceUserId: row.deviceUserId }));
    const changes = await this.linkAll(desired, null, actorUserId);
    return { applied: true, summary, rows: preview, changes };
  }

  // ---------- Section grid ----------

  async getGrid(query: GridQuery) {
    const roles = await resolveRoleSets();
    const where = await buildPersonWhere({ type: "student", classId: query.classId, sectionId: query.sectionId }, roles);
    const people = await repo.toPersonViews(await repo.findPeople(where), roles);
    const ids = people.map((person) => person.biometricId).filter((id): id is string => Boolean(id));
    const names = new DeviceNames(ids.length ? await repo.findDeviceUsers({ deviceUserId: { in: ids } }) : []);

    return people
      .map((person) => ({ ...person, deviceName: person.biometricId ? names.get(person.biometricId) : null }))
      .sort(
        (a, b) =>
          compareDeviceIds(a.rollNumber ?? "￿", b.rollNumber ?? "￿") || a.fullname.localeCompare(b.fullname)
      );
  }

  /** All or nothing: swaps inside the grid depend on each other. */
  async saveGrid(dto: GridSaveDto, actorUserId: string) {
    const desired = dto.rows.map((row) => ({ userId: row.userId, deviceUserId: row.deviceUserId }));
    const moveSince = toSince(dto.reassignFrom, "today");

    if (!dto.confirm) {
      const { plan, names } = await runInTransaction((tx) => this.plan(tx, desired, moveSince));
      return {
        applied: false,
        changes: plan.userChanges.filter((change) => change.before !== change.after),
        conflicts: plan.conflicts.map((conflict) => ({ ...conflict, message: describeConflict(conflict, names) })),
      };
    }
    return { applied: true, changes: await this.linkAll(desired, moveSince, actorUserId), conflicts: [] };
  }

  // ---------- Bulk unlink ----------

  async bulkUnlink(dto: BulkUnlinkDto, actorUserId: string) {
    const roles = await resolveRoleSets();
    const { userIds, confirm, ...scope } = dto;
    const where = userIds
      ? { id: { in: userIds } }
      : await buildPersonWhere(scope, roles, { activeOnly: false });
    const linked = await repo.findPeople({ AND: [where, { biometricId: { not: null } }] });
    const people = await repo.toPersonViews(linked, roles);

    if (!confirm || people.length === 0) return { applied: false, count: people.length, people };
    const changes = await this.linkAll(
      people.map((person) => ({ userId: person.id, deviceUserId: null })),
      null,
      actorUserId
    );
    return { applied: true, count: changes.length, people };
  }

  // ---------- People ----------

  async listUnlinkedUsers(query: ListUnlinkedUsersQuery) {
    const roles = await resolveRoleSets();
    const { page, pageSize, ...scope } = query;
    const where: Prisma.UserWhereInput = { AND: [await buildPersonWhere(scope, roles), { biometricId: null }] };
    const [records, total] = await runInTransaction((tx) =>
      Promise.all([repo.findPeople(where, { skip: (page - 1) * pageSize, take: pageSize }, tx), repo.countPeople(where, tx)])
    );
    return { rows: await repo.toPersonViews(records, roles), total, page, pageSize };
  }

  async exportUnlinkedUsers(scope: PersonScope) {
    const roles = await resolveRoleSets();
    const where: Prisma.UserWhereInput = { AND: [await buildPersonWhere(scope, roles), { biometricId: null }] };
    return repo.toPersonViews(await repo.findPeople(where, { take: EXPORT_ROW_CAP }), roles);
  }

  async searchPeople(query: SearchPeopleQuery) {
    const roles = await resolveRoleSets();
    const { limit, ...scope } = query;
    const where = await buildPersonWhere(scope, roles);
    return repo.toPersonViews(await repo.findPeople(where, { take: limit }), roles);
  }

  // ---------- Summary ----------

  async summary() {
    const roles = await resolveRoleSets();
    const [studentWhere, staffWhere] = await Promise.all([
      buildPersonWhere({ type: "student" }, roles),
      buildPersonWhere({ type: "staff" }, roles),
    ]);
    const linked = (where: Prisma.UserWhereInput, isLinked: boolean) =>
      repo.countPeople({ AND: [where, { biometricId: isLinked ? { not: null } : null }] });
    const todayStart = nepalDayStart(nepalToday());

    const [linkedStudents, unlinkedStudents, linkedStaff, unlinkedStaff, unknownIds, punchesToday, unlinkedPunches, devices, deviceUsers, lastSyncAt] =
      await Promise.all([
        linked(studentWhere, true),
        linked(studentWhere, false),
        linked(staffWhere, true),
        linked(staffWhere, false),
        repo.punchStatsById({ userId: null }),
        repo.countPunches({ timestamp: { gte: todayStart } }),
        repo.countPunches({ userId: null }),
        repo.lastPunchPerDevice(),
        repo.deviceUserCountsBySerial(),
        repo.lastSyncAt(),
      ]);

    const usersBySerial = new Map(deviceUsers.map((row) => [row.deviceSerial, row]));
    const serials = new Set([...devices.map((row) => row.deviceId ?? "unknown"), ...usersBySerial.keys()]);
    const punchesBySerial = new Map(devices.map((row) => [row.deviceId ?? "unknown", row]));

    return {
      students: { linked: linkedStudents, unlinked: unlinkedStudents },
      staff: { linked: linkedStaff, unlinked: unlinkedStaff },
      unknownDeviceIds: unknownIds.length,
      punchesToday,
      unlinkedPunches,
      lastSyncAt,
      devices: [...serials].sort().map((serial) => ({
        deviceSerial: serial,
        punchCount: punchesBySerial.get(serial)?._count._all ?? 0,
        lastPunchAt: punchesBySerial.get(serial)?._max.timestamp ?? null,
        lastSyncAt: punchesBySerial.get(serial)?._max.createdAt ?? null,
        deviceUserCount: usersBySerial.get(serial)?._count._all ?? 0,
        deviceUsersSyncedAt: usersBySerial.get(serial)?._max.lastSeenAt ?? null,
      })),
    };
  }
}

export const attendanceDeviceService = new AttendanceDeviceService();
