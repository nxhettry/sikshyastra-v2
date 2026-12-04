import { apiClient } from "@/lib/api/client";

export interface AnonymousReply {
  id: string;
  content: string;
  fromStaff: boolean;
  createdAt: string;
}

export interface AnonymousMessage {
  id: string;
  content: string;
  isRead?: boolean;
  createdAt: string;
  replies: AnonymousReply[];
}

export interface AnonymousMessageListResponse {
  items: AnonymousMessage[];
  total: number;
  page?: number;
  limit?: number;
}

export const anonymousMessageApi = {
  submit: async (content: string) =>
    apiClient.post("/anonymous-messages", { content }),

  list: async (page = 1, limit = 20) =>
    apiClient.get<AnonymousMessageListResponse>(
      `/anonymous-messages?page=${page}&limit=${limit}`
    ),

  listMine: async () =>
    apiClient.get<AnonymousMessageListResponse>("/anonymous-messages/mine"),

  reply: async (id: string, content: string) =>
    apiClient.post(`/anonymous-messages/${id}/replies`, { content }),

  markRead: async (id: string) =>
    apiClient.patch(`/anonymous-messages/${id}/read`, {}),
};
