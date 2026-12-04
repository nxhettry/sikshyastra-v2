"use client";

import { memo, useCallback } from "react";
import type { ActivityReport } from "@/service/reports/api";
import { Meter } from "../shared/charts";
import type { DataColumn } from "../shared/DataTable";
import { ReportTableSection } from "../shared/ReportTableSection";
import { formatDateTime, formatPct, formatRole } from "../shared/report-format";

type RoleRow = ActivityReport["roles"][number];
type TopUserRow = ActivityReport["topUsers"][number];
type InactiveRow = ActivityReport["inactive"][number];

const nameCell = (name: string) => <span className="font-medium text-gray-900 dark:text-gray-100">{name}</span>;
const lastLoginText = (value: string | null) => (value ? formatDateTime(value) : "Never (since tracking began)");

const ROLE_COLUMNS: DataColumn<RoleRow>[] = [
  { key: "role", label: "Role", render: (r) => formatRole(r.role), sortValue: (r) => r.role },
  { key: "accounts", label: "Accounts", numeric: true, render: (r) => r.accounts, sortValue: (r) => r.accounts },
  { key: "active", label: "Signed in", numeric: true, render: (r) => r.activeUsers, sortValue: (r) => r.activeUsers },
  { key: "adoption", label: "Adoption", render: (r) => <Meter value={r.adoptionPct} />, sortValue: (r) => r.adoptionPct },
  { key: "logins", label: "Logins", numeric: true, render: (r) => r.logins, sortValue: (r) => r.logins },
];

const TOP_USER_COLUMNS: DataColumn<TopUserRow>[] = [
  { key: "name", label: "User", render: (r) => nameCell(r.name), sortValue: (r) => r.name },
  { key: "role", label: "Role", render: (r) => formatRole(r.role), sortValue: (r) => r.role },
  { key: "logins", label: "Logins", numeric: true, render: (r) => r.logins, sortValue: (r) => r.logins },
  { key: "last", label: "Last login", render: (r) => formatDateTime(r.lastLogin), sortValue: (r) => r.lastLogin },
];

const INACTIVE_COLUMNS: DataColumn<InactiveRow>[] = [
  { key: "name", label: "User", render: (r) => nameCell(r.name), sortValue: (r) => r.name },
  { key: "role", label: "Role", render: (r) => formatRole(r.role), sortValue: (r) => r.role },
  { key: "last", label: "Last login", render: (r) => lastLoginText(r.lastLogin), sortValue: (r) => r.lastLogin },
];

const roleKey = (r: RoleRow) => r.role;
const userKey = (r: TopUserRow | InactiveRow) => r.userId;

export const RoleActivityTable = memo(function RoleActivityTable({ rows, meta }: { rows: RoleRow[]; meta: string }) {
  const buildTable = useCallback(
    () => ({
      heading: "User Activity Report - Roles",
      meta,
      head: ["Role", "Accounts", "Signed in", "Adoption", "Logins"],
      body: rows.map((r) => [formatRole(r.role), r.accounts, r.activeUsers, formatPct(r.adoptionPct), r.logins]),
    }),
    [rows, meta],
  );
  return (
    <ReportTableSection
      caption="Adoption is the share of accounts that signed in at least once"
      buildTable={buildTable}
      columns={ROLE_COLUMNS}
      rows={rows}
      rowKey={roleKey}
      emptyText="No accounts for this selection."
    />
  );
});

export const TopUsersTable = memo(function TopUsersTable({ rows, meta }: { rows: TopUserRow[]; meta: string }) {
  const buildTable = useCallback(
    () => ({
      heading: "User Activity Report - Most active users",
      meta,
      head: ["User", "Role", "Logins", "Last login"],
      body: rows.map((r) => [r.name, formatRole(r.role), r.logins, formatDateTime(r.lastLogin)]),
    }),
    [rows, meta],
  );
  return (
    <ReportTableSection
      caption={`Top ${rows.length} by number of logins`}
      buildTable={buildTable}
      columns={TOP_USER_COLUMNS}
      rows={rows}
      rowKey={userKey}
      emptyText="Nobody signed in during this period."
    />
  );
});

export const InactiveUsersTable = memo(function InactiveUsersTable({
  rows,
  total,
  meta,
}: {
  rows: InactiveRow[];
  total: number;
  meta: string;
}) {
  const buildTable = useCallback(
    () => ({
      heading: "User Activity Report - Accounts that did not sign in",
      meta,
      head: ["User", "Role", "Last login"],
      body: rows.map((r) => [r.name, formatRole(r.role), lastLoginText(r.lastLogin)]),
    }),
    [rows, meta],
  );
  return (
    <ReportTableSection
      caption={
        total > rows.length
          ? `Showing ${rows.length} of ${total} accounts with no login in this period`
          : `${total} ${total === 1 ? "account" : "accounts"} with no login in this period`
      }
      buildTable={buildTable}
      columns={INACTIVE_COLUMNS}
      rows={rows}
      rowKey={userKey}
      emptyText="Every account signed in during this period."
      maxHeightClass="max-h-[32rem]"
    />
  );
});
