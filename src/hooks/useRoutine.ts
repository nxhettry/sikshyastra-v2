import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  routineApi,
  type ClassRoutine,
  type CopyDayInput,
  type CreateRoutineInput,
  type CreateSlotInput,
  type RoutineIdentity,
  type SlotDeletePreview,
  type UpdateSlotInput,
  type UpsertPeriodsInput,
} from "@/service/routine/api";

// Slots change rarely once a routine is set up (bell schedule is close to
// fixed); periods change more often while building the grid but there's no
// polling need — every mutation below invalidates exactly the identity key
// it touched, so staleTime just controls "how long until an unrelated
// remount refetches", not correctness.
const ROUTINE_STALE_TIME = 10 * 60 * 1000;

const routineQueryKey = (identity: RoutineIdentity) => [
  "routine",
  identity.classId,
  identity.sectionId ?? "none",
  identity.academicYear,
];

const TIMETABLE_STALE_TIME = 5 * 60 * 1000;

export function useMyTimetable(enabled = true) {
  return useQuery({
    queryKey: ["teacherTimetable", "me"],
    queryFn: () => routineApi.myTimetable(),
    staleTime: TIMETABLE_STALE_TIME,
    refetchOnWindowFocus: false,
    enabled,
  });
}

export function useTeacherTimetable(teacherId: string | undefined) {
  return useQuery({
    queryKey: ["teacherTimetable", teacherId ?? "none"],
    queryFn: () => routineApi.teacherTimetable(teacherId as string),
    staleTime: TIMETABLE_STALE_TIME,
    refetchOnWindowFocus: false,
    enabled: Boolean(teacherId),
  });
}

export function useRoutine(identity: RoutineIdentity, enabled = true) {
  return useQuery<ClassRoutine | null>({
    queryKey: routineQueryKey(identity),
    queryFn: () => routineApi.get(identity),
    staleTime: ROUTINE_STALE_TIME,
    refetchOnWindowFocus: false,
    enabled: enabled && Boolean(identity.classId && identity.academicYear),
  });
}

export function useEnsureRoutine() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateRoutineInput) => routineApi.ensure(data),
    onSuccess: (routine, variables) => {
      queryClient.setQueryData(routineQueryKey(variables), routine);
    },
  });
}

export function useCreateSlot(identity: RoutineIdentity) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ routineId, data }: { routineId: string; data: CreateSlotInput }) =>
      routineApi.createSlot(routineId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: routineQueryKey(identity) }),
  });
}

export function useUpdateSlot(identity: RoutineIdentity) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      routineId,
      slotId,
      data,
    }: {
      routineId: string;
      slotId: string;
      data: UpdateSlotInput;
    }) => routineApi.updateSlot(routineId, slotId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: routineQueryKey(identity) }),
  });
}

export function usePreviewSlotDelete() {
  return useMutation<SlotDeletePreview, unknown, { routineId: string; slotId: string }>({
    mutationFn: ({ routineId, slotId }) => routineApi.previewSlotDelete(routineId, slotId),
  });
}

export function useDeleteSlot(identity: RoutineIdentity) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ routineId, slotId }: { routineId: string; slotId: string }) =>
      routineApi.deleteSlot(routineId, slotId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: routineQueryKey(identity) }),
  });
}

export function useUpsertPeriods(identity: RoutineIdentity) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ routineId, data }: { routineId: string; data: UpsertPeriodsInput }) =>
      routineApi.upsertPeriods(routineId, data),
    onSuccess: (_result, variables) => {
      // A dry run never changed anything server-side — nothing to refetch.
      if (variables.data.dryRun) return;
      queryClient.invalidateQueries({ queryKey: routineQueryKey(identity) });
    },
  });
}

export function useCopyDay(identity: RoutineIdentity) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ routineId, data }: { routineId: string; data: CopyDayInput }) =>
      routineApi.copyDay(routineId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: routineQueryKey(identity) }),
  });
}
