import { apiClient } from "@/lib/api/client";
import { buildApiUrl } from "@/lib/api/base-url";

export type PersonType = "student" | "staff";
export type LinkedFilter = "all" | "linked" | "unlinked";

export interface DevicePerson {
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

export interface Paged<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PersonScope {
  type?: PersonType;
  role?: string;
  classId?: string;
  sectionId?: string;
  departmentId?: string;
  search?: string;
}

export interface PunchFilters extends PersonScope {
  from?: string;
  to?: string;
  deviceSerial?: string;
  linked?: LinkedFilter;
  deviceUserId?: string;
  userId?: string;
  sort?: "asc" | "desc";
}

export interface PageParams {
  page: number;
  pageSize: number;
}

export interface PunchRow {
  id: string;
  timestamp: string;
  deviceTime: string | null;
  clockSkewMs: number | null;
  deviceUserId: string;
  deviceName: string | null;
  deviceSerial: string | null;
  punchState: string | null;
  verifyType: number | null;
  user: DevicePerson | null;
}

export interface DeviceIdRow {
  deviceUserId: string;
  deviceName: string | null;
  devices: string[];
  punchCount: number;
  unlinkedPunchCount: number;
  firstPunchAt: string | null;
  lastPunchAt: string | null;
  linkedUser: DevicePerson | null;
  suggestedUser: DevicePerson | null;
}

export interface DeviceIdFilters {
  linked?: LinkedFilter;
  search?: string;
  deviceSerial?: string;
}

export interface DeviceSummary {
  students: { linked: number; unlinked: number };
  staff: { linked: number; unlinked: number };
  unknownDeviceIds: number;
  punchesToday: number;
  unlinkedPunches: number;
  lastSyncAt: string | null;
  devices: Array<{
    deviceSerial: string;
    punchCount: number;
    lastPunchAt: string | null;
    lastSyncAt: string | null;
    deviceUserCount: number;
    deviceUsersSyncedAt: string | null;
  }>;
}

export interface AutoMatchRow {
  deviceUserId: string;
  deviceName: string | null;
  unlinkedPunchCount: number;
  user: DevicePerson;
}

export interface GridRow extends DevicePerson {
  deviceName: string | null;
}

/** "all" moves every punch; a YYYY-MM-DD date moves punches from that day. */
export type ReassignFrom = "all" | string;

export interface LinkChange {
  userId: string;
  before: string | null;
  after: string | null;
  punchesMoved: number;
}

export interface LinkConflict {
  userId: string;
  deviceUserId: string | null;
  reason: "id_taken" | "duplicate_id" | "duplicate_user";
  heldByUserId?: string;
  message: string;
}

export interface BulkLinkRowInput {
  deviceUserId: string;
  userId?: string;
  userIdentifier?: string;
}

export type BulkRowStatus = "ok" | "unchanged" | "conflict" | "not_found";

export interface BulkLinkResult {
  applied: boolean;
  summary: { ok: number; unchanged: number; conflict: number; notFound: number };
  rows: Array<{
    row: number;
    deviceUserId: string;
    userIdentifier: string | null;
    userId: string | null;
    fullname: string | null;
    punchesToAttach: number;
    status: BulkRowStatus;
    message: string | null;
  }>;
  changes?: LinkChange[];
}

export interface GridSaveResult {
  applied: boolean;
  changes: Array<Omit<LinkChange, "punchesMoved"> & { punchesMoved?: number }>;
  conflicts: LinkConflict[];
}

export interface BulkUnlinkInput extends Omit<PersonScope, "search" | "role"> {
  userIds?: string[];
  confirm: boolean;
}

export interface BulkUnlinkResult {
  applied: boolean;
  count: number;
  people: DevicePerson[];
}

const toQuery = (params: object) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.append(key, String(value));
  }
  return search.toString();
};

const BASE = "/attendance-device";

export const attendanceDeviceApi = {
  summary: () => apiClient.get<DeviceSummary>(`${BASE}/summary`),

  punches: (filters: PunchFilters & PageParams) =>
    apiClient.get<Paged<PunchRow>>(`${BASE}/punches?${toQuery(filters)}`),

  punchesExportUrl: (filters: PunchFilters) => buildApiUrl(`${BASE}/punches/export?${toQuery(filters)}`),

  deviceIds: (filters: DeviceIdFilters & PageParams) =>
    apiClient.get<Paged<DeviceIdRow>>(`${BASE}/ids?${toQuery(filters)}`),

  unlinkedUsers: (filters: PersonScope & { type: PersonType } & PageParams) =>
    apiClient.get<Paged<DevicePerson>>(`${BASE}/unlinked-users?${toQuery(filters)}`),

  unlinkedUsersExportUrl: (filters: PersonScope & { type: PersonType }) =>
    buildApiUrl(`${BASE}/unlinked-users/export?${toQuery(filters)}`),

  people: (filters: PersonScope & { limit?: number }) =>
    apiClient.get<DevicePerson[]>(`${BASE}/people?${toQuery(filters)}`),

  autoMatch: (scope: Omit<PersonScope, "search" | "role">) =>
    apiClient.get<AutoMatchRow[]>(`${BASE}/auto-match?${toQuery(scope)}`),

  grid: (scope: { classId?: string; sectionId?: string }) =>
    apiClient.get<GridRow[]>(`${BASE}/grid?${toQuery(scope)}`),

  saveGrid: (data: {
    rows: Array<{ userId: string; deviceUserId: string | null }>;
    reassignFrom?: ReassignFrom;
    confirm: boolean;
  }) => apiClient.post<GridSaveResult>(`${BASE}/grid`, data),

  createLink: (data: { deviceUserId: string; userId: string }) =>
    apiClient.post<LinkChange>(`${BASE}/links`, data),

  updateLink: (userId: string, data: { deviceUserId?: string; newUserId?: string; reassignFrom?: ReassignFrom }) =>
    apiClient.patch<LinkChange[]>(`${BASE}/links/${userId}`, data),

  deleteLink: (userId: string) => apiClient.delete<LinkChange>(`${BASE}/links/${userId}`),

  bulkLink: (data: { rows: BulkLinkRowInput[]; confirm: boolean }) =>
    apiClient.post<BulkLinkResult>(`${BASE}/links/bulk`, data),

  bulkUnlink: (data: BulkUnlinkInput) => apiClient.post<BulkUnlinkResult>(`${BASE}/links/bulk-unlink`, data),
};
