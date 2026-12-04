import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  attendanceDeviceApi,
  BulkLinkRowInput,
  BulkUnlinkInput,
  DeviceIdFilters,
  PageParams,
  PersonScope,
  PersonType,
  PunchFilters,
  ReassignFrom,
} from "@/service/attendance-device/api";

const ROOT = "attendance-device";
const LIST_STALE_MS = 30 * 1000;
const SUMMARY_STALE_MS = 60 * 1000;

export const attendanceDeviceKeys = {
  all: [ROOT] as const,
  summary: () => [ROOT, "summary"] as const,
  punches: (filters: PunchFilters & PageParams) => [ROOT, "punches", filters] as const,
  ids: (filters: DeviceIdFilters & PageParams) => [ROOT, "ids", filters] as const,
  unlinked: (filters: PersonScope & { type: PersonType } & PageParams) => [ROOT, "unlinked", filters] as const,
  people: (filters: PersonScope) => [ROOT, "people", filters] as const,
  autoMatch: (scope: Omit<PersonScope, "search" | "role">) => [ROOT, "auto-match", scope] as const,
  grid: (scope: { classId?: string; sectionId?: string }) => [ROOT, "grid", scope] as const,
};

export const useDeviceSummary = () =>
  useQuery({
    queryKey: attendanceDeviceKeys.summary(),
    queryFn: attendanceDeviceApi.summary,
    staleTime: SUMMARY_STALE_MS,
    refetchOnWindowFocus: false,
  });

export const useDevicePunches = (filters: PunchFilters & PageParams) =>
  useQuery({
    queryKey: attendanceDeviceKeys.punches(filters),
    queryFn: () => attendanceDeviceApi.punches(filters),
    placeholderData: keepPreviousData,
    staleTime: LIST_STALE_MS,
    refetchOnWindowFocus: false,
  });

export const useDeviceIds = (filters: DeviceIdFilters & PageParams, enabled = true) =>
  useQuery({
    queryKey: attendanceDeviceKeys.ids(filters),
    queryFn: () => attendanceDeviceApi.deviceIds(filters),
    placeholderData: keepPreviousData,
    staleTime: LIST_STALE_MS,
    refetchOnWindowFocus: false,
    enabled,
  });

export const useUnlinkedPeople = (filters: PersonScope & { type: PersonType } & PageParams) =>
  useQuery({
    queryKey: attendanceDeviceKeys.unlinked(filters),
    queryFn: () => attendanceDeviceApi.unlinkedUsers(filters),
    placeholderData: keepPreviousData,
    staleTime: LIST_STALE_MS,
    refetchOnWindowFocus: false,
  });

export const usePeopleSearch = (filters: PersonScope, enabled = true) =>
  useQuery({
    queryKey: attendanceDeviceKeys.people(filters),
    queryFn: () => attendanceDeviceApi.people({ ...filters, limit: 20 }),
    placeholderData: keepPreviousData,
    staleTime: LIST_STALE_MS,
    refetchOnWindowFocus: false,
    enabled,
  });

export const useAutoMatch = (scope: Omit<PersonScope, "search" | "role">, enabled: boolean) =>
  useQuery({
    queryKey: attendanceDeviceKeys.autoMatch(scope),
    queryFn: () => attendanceDeviceApi.autoMatch(scope),
    staleTime: LIST_STALE_MS,
    refetchOnWindowFocus: false,
    enabled,
  });

export const useLinkGrid = (scope: { classId?: string; sectionId?: string }) =>
  useQuery({
    queryKey: attendanceDeviceKeys.grid(scope),
    queryFn: () => attendanceDeviceApi.grid(scope),
    staleTime: LIST_STALE_MS,
    refetchOnWindowFocus: false,
    enabled: Boolean(scope.classId || scope.sectionId),
  });

// Linking changes punches, so attendance screens that read them refresh too.
const useInvalidateAfterLink = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: attendanceDeviceKeys.all });
    queryClient.invalidateQueries({ queryKey: ["staff-attendance"] });
    queryClient.invalidateQueries({ queryKey: ["staff-attendance-range"] });
    queryClient.invalidateQueries({ queryKey: ["student-attendance"] });
    queryClient.invalidateQueries({ queryKey: ["student-attendance-range"] });
    queryClient.invalidateQueries({ queryKey: ["studentAttendance"] });
    queryClient.invalidateQueries({ queryKey: ["attendanceLogs"] });
  };
};

const punchesText = (count: number) => `${count} punch${count === 1 ? "" : "es"}`;

const onMutationError = (fallback: string) => (error: Error) => toast.error(error.message || fallback);

export const useCreateDeviceLink = () => {
  const invalidate = useInvalidateAfterLink();
  return useMutation({
    mutationFn: attendanceDeviceApi.createLink,
    onSuccess: (change) => {
      invalidate();
      toast.success(`Linked device ID ${change.after}. ${punchesText(change.punchesMoved)} attached.`);
    },
    onError: onMutationError("Failed to link device ID"),
  });
};

export const useUpdateDeviceLink = () => {
  const invalidate = useInvalidateAfterLink();
  return useMutation({
    mutationFn: ({
      userId,
      data,
    }: {
      userId: string;
      data: { deviceUserId?: string; newUserId?: string; reassignFrom?: ReassignFrom };
    }) => attendanceDeviceApi.updateLink(userId, data),
    onSuccess: (changes) => {
      invalidate();
      const moved = changes.reduce((sum, change) => sum + change.punchesMoved, 0);
      toast.success(`Device link updated. ${punchesText(moved)} moved.`);
    },
    onError: onMutationError("Failed to update device link"),
  });
};

export const useDeleteDeviceLink = () => {
  const invalidate = useInvalidateAfterLink();
  return useMutation({
    mutationFn: attendanceDeviceApi.deleteLink,
    onSuccess: (change) => {
      invalidate();
      toast.success(`Unlinked device ID ${change.before}. ${punchesText(change.punchesMoved)} are now unlinked.`);
    },
    onError: onMutationError("Failed to unlink device ID"),
  });
};

/** Preview (confirm: false) never writes, so only a confirmed run refreshes data. */
export const useBulkDeviceLink = () => {
  const invalidate = useInvalidateAfterLink();
  return useMutation({
    mutationFn: (data: { rows: BulkLinkRowInput[]; confirm: boolean }) => attendanceDeviceApi.bulkLink(data),
    onSuccess: (result) => {
      if (!result.applied) return;
      invalidate();
      toast.success(`Linked ${result.summary.ok} device ID${result.summary.ok === 1 ? "" : "s"}.`);
    },
    onError: onMutationError("Failed to process bulk link"),
  });
};

export const useSaveLinkGrid = () => {
  const invalidate = useInvalidateAfterLink();
  return useMutation({
    mutationFn: attendanceDeviceApi.saveGrid,
    onSuccess: (result) => {
      if (!result.applied) return;
      invalidate();
      toast.success(`Saved ${result.changes.length} change${result.changes.length === 1 ? "" : "s"}.`);
    },
    onError: onMutationError("Failed to save device IDs"),
  });
};

export const useBulkDeviceUnlink = () => {
  const invalidate = useInvalidateAfterLink();
  return useMutation({
    mutationFn: (data: BulkUnlinkInput) => attendanceDeviceApi.bulkUnlink(data),
    onSuccess: (result) => {
      if (!result.applied) return;
      invalidate();
      toast.success(`Unlinked ${result.count} ${result.count === 1 ? "person" : "people"}.`);
    },
    onError: onMutationError("Failed to unlink"),
  });
};
