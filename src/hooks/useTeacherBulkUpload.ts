import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userApi, type TeacherBulkUploadRow } from "@/app/admin/user/api";

export const useTeacherBulkUpload = () => {
  const queryClient = useQueryClient();

  const validate = useMutation({
    mutationFn: (payload: { rows: TeacherBulkUploadRow[] }) =>
      userApi.bulkValidateTeachers(payload.rows),
  });

  const commit = useMutation({
    mutationFn: (payload: { rows: TeacherBulkUploadRow[] }) =>
      userApi.bulkCommitTeachers(payload.rows),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });

  return { validate, commit };
};
