import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/app/(auth)/api";

export function useChangePassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      currentPassword,
      newPassword,
    }: {
      currentPassword: string;
      newPassword: string;
    }) => {
      return await authApi.changePassword(currentPassword, newPassword);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
  });
}
