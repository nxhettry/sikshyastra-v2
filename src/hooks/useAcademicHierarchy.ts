import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  academicHierarchyApi,
  type HierarchyDiffRow,
  type ResolveMissingHierarchyPayload,
} from "@/service/academic-hierarchy/api";

export const useAcademicHierarchy = () => {
  const queryClient = useQueryClient();

  const diff = useMutation({
    mutationFn: (rows: HierarchyDiffRow[]) => academicHierarchyApi.diff(rows),
  });

  const resolve = useMutation({
    mutationFn: (payload: ResolveMissingHierarchyPayload) => academicHierarchyApi.resolve(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["academic-years"] });
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["classes"] });
    },
  });

  return { diff, resolve };
};
