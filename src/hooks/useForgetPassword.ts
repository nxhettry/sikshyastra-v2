import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/app/(auth)/api";

export function useForgetPassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ newPassword }: { newPassword: string }) => {
      return await authApi.resetOwnPassword(newPassword);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
  });
}
