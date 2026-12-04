import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { studentPwaApi, StudentProfileData } from "@/service/student-pwa/api";

export const useStudentProfile = (enabled = true) => {
  return useQuery<StudentProfileData>({
    queryKey: ["studentProfile"],
    queryFn: studentPwaApi.getMyProfile,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled,
  });
};

export const useUpdateStudentPhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: studentPwaApi.updateMyPhoto,
    onSuccess: async ({ photoUrl }) => {
      await queryClient.cancelQueries({ queryKey: ["studentProfile"] });
      queryClient.setQueryData<StudentProfileData>(["studentProfile"], (profile) =>
        profile ? { ...profile, photoUrl } : profile
      );
      await queryClient.invalidateQueries({ queryKey: ["studentProfile"] });
    },
  });
};
