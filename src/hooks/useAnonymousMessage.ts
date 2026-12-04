import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  anonymousMessageApi,
  AnonymousMessageListResponse,
} from "@/service/anonymous-messages/api";
import { toast } from "sonner";

export const useSubmitAnonymousMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => anonymousMessageApi.submit(content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myAnonymousMessages"] });
    },
    onError: () => toast.error("Failed to send message. Please try again."),
  });
};

export const useAnonymousMessages = (page = 1, limit = 20) => {
  return useQuery<AnonymousMessageListResponse>({
    queryKey: ["anonymousMessages", page, limit],
    queryFn: () => anonymousMessageApi.list(page, limit),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useMyAnonymousMessages = () => {
  return useQuery<AnonymousMessageListResponse>({
    queryKey: ["myAnonymousMessages"],
    queryFn: () => anonymousMessageApi.listMine(),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useReplyToMessage = (scope: "inbox" | "mine") => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, content }: { id: string; content: string }) =>
      anonymousMessageApi.reply(id, content),
    onSuccess: () => {
      const key = scope === "inbox" ? "anonymousMessages" : "myAnonymousMessages";
      queryClient.invalidateQueries({ queryKey: [key] });
    },
    onError: () => toast.error("Failed to send reply. Please try again."),
  });
};

export const useMarkMessageRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => anonymousMessageApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["anonymousMessages"] });
    },
  });
};
