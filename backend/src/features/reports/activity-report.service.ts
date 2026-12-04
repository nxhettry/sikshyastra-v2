import { NEPAL_OFFSET_MS, nepalDaysWindow, toNepalDateString } from "../../lib/nepal-time";
import { eachDayKey } from "../../lib/school-days";
import { ActivityReportQuery } from "./reports.dto";
import { reportsRepository } from "./reports.repo";
import { createServiceError, increment, percent, round1, sortedCounts, Counter } from "./report-utils";

const TOP_USERS = 15;
const MAX_LIST_ROWS = 300;

const nepalHour = (instant: Date) => new Date(instant.getTime() + NEPAL_OFFSET_MS).getUTCHours();

class ActivityReportService {
  async getReport(query: ActivityReportQuery) {
    const window = nepalDaysWindow(query.startDate, query.endDate);
    if (!window) throw createServiceError("Invalid date range", 400);

    const [events, accounts, trackingSince] = await Promise.all([
      reportsRepository.findLoginEvents(window, query.role),
      reportsRepository.findLoginAccounts(query.role),
      reportsRepository.findFirstLoginAt(),
    ]);

    const accountById = new Map(accounts.map((account) => [account.id, account]));
    const perUser = new Map<string, { logins: number; last: Date; role: string }>();
    const perDay = new Map<string, { logins: number; users: Set<string> }>();
    const devices: Counter = new Map();
    const hours = Array.from({ length: 24 }, () => 0);

    for (const event of events) {
      const user = perUser.get(event.userId) ?? { logins: 0, last: event.createdAt, role: event.role };
      user.logins += 1;
      if (event.createdAt > user.last) user.last = event.createdAt;
      perUser.set(event.userId, user);

      const day = toNepalDateString(event.createdAt);
      const point = perDay.get(day) ?? { logins: 0, users: new Set<string>() };
      point.logins += 1;
      point.users.add(event.userId);
      perDay.set(day, point);

      increment(devices, event.device);
      hours[nepalHour(event.createdAt)] += 1;
    }

    const roles = new Map<string, { accounts: number; activeUsers: number; logins: number }>();
    const roleRow = (role: string) => {
      const key = role.toLowerCase();
      const row = roles.get(key) ?? { accounts: 0, activeUsers: 0, logins: 0 };
      roles.set(key, row);
      return row;
    };
    accounts.forEach((account) => (roleRow(account.role).accounts += 1));
    perUser.forEach((user) => {
      const row = roleRow(user.role);
      row.activeUsers += 1;
      row.logins += user.logins;
    });

    const names = await reportsRepository.findUserNames(
      Array.from(perUser.keys()).filter((id) => !accountById.has(id))
    );
    const nameOf = (id: string) => accountById.get(id)?.fullname ?? names.get(id) ?? "Former user";

    const inactiveAccounts = accounts.filter((account) => !perUser.has(account.id));
    const lastLogins = await reportsRepository.findLastLogins(inactiveAccounts.map((account) => account.id));
    const activeAccounts = accounts.filter((account) => perUser.has(account.id)).length;

    return {
      range: { startDate: query.startDate, endDate: query.endDate },
      trackingSince: trackingSince ? toNepalDateString(trackingSince) : null,
      summary: {
        logins: events.length,
        activeUsers: perUser.size,
        accounts: accounts.length,
        adoptionPct: percent(activeAccounts, accounts.length),
        loginsPerActiveUser: perUser.size ? round1(events.length / perUser.size) : null,
        mobileShare: percent((devices.get("mobile") ?? 0) + (devices.get("tablet") ?? 0), events.length),
      },
      trend: eachDayKey(query.startDate, query.endDate).map((date) => ({
        date,
        logins: perDay.get(date)?.logins ?? 0,
        users: perDay.get(date)?.users.size ?? 0,
      })),
      roles: Array.from(roles, ([role, row]) => ({
        role,
        ...row,
        adoptionPct: percent(Math.min(row.activeUsers, row.accounts), row.accounts),
      })).sort((a, b) => b.accounts - a.accounts || a.role.localeCompare(b.role)),
      devices: sortedCounts(devices),
      hours: hours.map((count, hour) => ({ hour, count })),
      topUsers: Array.from(perUser, ([userId, user]) => ({
        userId,
        name: nameOf(userId),
        role: user.role,
        logins: user.logins,
        lastLogin: user.last,
      }))
        .sort((a, b) => b.logins - a.logins || a.name.localeCompare(b.name))
        .slice(0, TOP_USERS),
      inactive: inactiveAccounts
        .map((account) => ({
          userId: account.id,
          name: account.fullname,
          role: account.role.toLowerCase(),
          lastLogin: lastLogins.get(account.id) ?? null,
        }))
        .sort((a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name))
        .slice(0, MAX_LIST_ROWS),
      inactiveTotal: inactiveAccounts.length,
    };
  }
}

export const activityReportService = new ActivityReportService();
