import { useQuery } from "@tanstack/react-query";
import { userApi } from "@/app/admin/user/api";

// The API caps pages at 200; pickers need every teacher, not the default 30.
const TEACHER_LIST_LIMIT = 200;

export const useTeachers = (enabled = true) => {
  return useQuery({
    queryKey: ["teachers"],
    queryFn: async () => {
      const response = await userApi.getUsers({
        type: "teacher",
        status: "active",
        limit: TEACHER_LIST_LIMIT,
      });
      return response;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled,
  });
};
