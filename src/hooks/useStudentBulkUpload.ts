import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  studentRecordsApi,
  type BulkUploadRow,
} from "@/service/student-records/api";

export const useStudentBulkUpload = () => {
  const queryClient = useQueryClient();

  const validate = useMutation({
    mutationFn: (payload: { rows: BulkUploadRow[] }) =>
      studentRecordsApi.bulkValidate(payload.rows),
  });

  const commit = useMutation({
    mutationFn: (payload: { rows: BulkUploadRow[] }) =>
      studentRecordsApi.bulkCommit(payload.rows),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student-records"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
  });

  return { validate, commit };
};
