"use client";
import { noticeApi, NoticeFilters } from "@/service/notice/api";
import { CreateNoticeSchemaType } from "@/service/notice/schema";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "./useAuth";

export function useNotices(filter?: Partial<NoticeFilters>) {
  const { user, isLoading: isAuthLoading } = useAuth();

  return useQuery({
    queryKey: ["notices", filter],

    queryFn: async () => {
      const response = await noticeApi.getAll(filter);
      return response;
    },

    enabled: !!user && !isAuthLoading,

    staleTime: 20 * 60 * 1000,
  });
}

export function useCreateNotice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateNoticeSchemaType) => {
      const response = await noticeApi.create(data);
      return response;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notices"] });

      toast.success("Notice created successfully");
    },

    onError: (error) => {
      const errMsz =
        error instanceof Error ? error.message : "Failed to create notice";

      toast.error(errMsz);

      console.error("Error creating notice:", error);
    },
  });
}

export function useUpdateNotice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<CreateNoticeSchemaType>;
    }) => {
      const response = await noticeApi.update(id, data);
      return response;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notices"] });
      toast.success("Notice updated successfully");
    },

    onError: (error) => {
      const errMsz =
        error instanceof Error ? error.message : "Failed to update notice";
      toast.error(errMsz);
      console.error("Error updating notice:", error);
    },
  });
}

export function useDeleteNotice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await noticeApi.delete(id);
      return response;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notices"] });
      toast.success("Notice deleted successfully");
    },

    onError: (error) => {
      const errMsz =
        error instanceof Error ? error.message : "Failed to delete notice";
      toast.error(errMsz);
      console.error("Error deleting notice:", error);
    },
  });
}

export function useTogglePinNotice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await noticeApi.togglePin(id);
      return response;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notices"] });
      toast.success("Notice pin status updated");
    },

    onError: (error) => {
      const errMsz =
        error instanceof Error ? error.message : "Failed to toggle pin status";
      toast.error(errMsz);
      console.error("Error toggling pin:", error);
    },
  });
}
