import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { userApi, UserFilters } from "../api";
import { UserFormSchemaType } from "../form/schema";
import { toast } from "sonner";

interface UseUsersOptions {
  enabled?: boolean;
}

export function useUsers(filters?: UserFilters, options?: UseUsersOptions) {
  return useQuery({
    queryKey: [
      "users",
      filters?.type ?? "all",
      filters?.search ?? "",
      filters?.status ?? "all",
      filters?.page ?? 1,
      filters?.limit ?? 30,
    ],
    queryFn: async () => {
      const response = await userApi.getUsers(filters);
      return response;
    },
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UserFormSchemaType) => {
      const response = await userApi.createUser(data);
      return response;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("User created successfully!");
    },

    onError: (error: any) => {
      console.error("Create user error:", error);
      const errorMessage = error?.message || "Failed to create user";
      toast.error(errorMessage);
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      data,
    }: {
      userId: string;
      data: Partial<UserFormSchemaType>;
    }) => {
      const response = await userApi.updateUser(userId, data);
      return response;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("User updated successfully!");
    },

    onError: (error: any) => {
      console.error("Update user error:", error);
      const errorMessage = error?.message || "Failed to update user";
      toast.error(errorMessage);
    },
  });
}

// A 409 with details.blocked is the 15-day cooldown — the form shows its
// own "reset anyway?" confirmation for that case, so it shouldn't also get
// a generic error toast.
const isCooldownBlock = (error: any) =>
  error?.statusCode === 409 && error?.details?.blocked === true;

export function useCreateCredentials() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, override = false }: { userId: string; override?: boolean }) => {
      return await userApi.createCredentials(userId, override);
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },

    onError: (error: any) => {
      console.error("Create credentials error:", error);
      if (isCooldownBlock(error)) return;
      const errorMessage = error?.message || "Failed to create login";
      toast.error(errorMessage);
    },
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async ({ userId, override = false }: { userId: string; override?: boolean }) => {
      return await userApi.resetPassword(userId, override);
    },

    onError: (error: any) => {
      console.error("Reset password error:", error);
      if (isCooldownBlock(error)) return;
      const errorMessage = error?.message || "Failed to reset password";
      toast.error(errorMessage);
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const response = await userApi.deleteUser(userId);
      return response;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("User deleted successfully!");
    },

    onError: (error: any) => {
      console.error("Delete user error:", error);
      const errorMessage = error?.message || "Failed to delete user";
      toast.error(errorMessage);
    },
  });
}
