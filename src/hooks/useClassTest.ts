import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  classTestApi,
  type ClassTestFilters,
  type CreateClassTestInput,
  type ResultEntryInput,
  type UpdateClassTestInput,
} from "@/service/class-test/api";

// Test metadata changes rarely once created — long staleTime. Marks change
// while a teacher is actively entering them, so that query is invalidated
// on every save rather than relying on a short staleTime to catch up.
const LIST_STALE_TIME = 5 * 60 * 1000;

const listKey = (filters: ClassTestFilters) => ["class-tests", filters];
const detailKey = (id: string) => ["class-test", id];
const rosterKey = (id: string) => ["class-test", id, "roster"];

export function useClassTests(filters: ClassTestFilters = {}) {
  return useQuery({
    queryKey: listKey(filters),
    queryFn: () => classTestApi.list(filters),
    staleTime: LIST_STALE_TIME,
    refetchOnWindowFocus: false,
  });
}

export function useClassTest(id: string, enabled = true) {
  return useQuery({
    queryKey: detailKey(id),
    queryFn: () => classTestApi.getById(id),
    staleTime: LIST_STALE_TIME,
    refetchOnWindowFocus: false,
    enabled: enabled && Boolean(id),
  });
}

export function useClassTestRoster(id: string, enabled = true) {
  return useQuery({
    queryKey: rosterKey(id),
    queryFn: () => classTestApi.getRoster(id),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
    enabled: enabled && Boolean(id),
  });
}

export function useCreateClassTest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateClassTestInput) => classTestApi.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["class-tests"] }),
  });
}

export function useUpdateClassTest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateClassTestInput }) =>
      classTestApi.update(id, data),
    onSuccess: (test) => {
      queryClient.invalidateQueries({ queryKey: detailKey(test.id) });
      queryClient.invalidateQueries({ queryKey: ["class-tests"] });
    },
  });
}

export function useDeleteClassTest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => classTestApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["class-tests"] }),
  });
}

export function usePublishClassTest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => classTestApi.publish(id),
    onSuccess: (test) => {
      queryClient.invalidateQueries({ queryKey: detailKey(test.id) });
      queryClient.invalidateQueries({ queryKey: ["class-tests"] });
    },
  });
}

export function useSaveClassTestResults() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, results }: { id: string; results: ResultEntryInput[] }) =>
      classTestApi.saveResults(id, results),
    onSuccess: (test) => {
      queryClient.invalidateQueries({ queryKey: detailKey(test.id) });
      queryClient.invalidateQueries({ queryKey: rosterKey(test.id) });
    },
  });
}

export function useMyClassTestResults() {
  return useQuery({
    queryKey: ["class-test-results", "me"],
    queryFn: () => classTestApi.getMyResults(),
    staleTime: LIST_STALE_TIME,
    refetchOnWindowFocus: false,
  });
}
