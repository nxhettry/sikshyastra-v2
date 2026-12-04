import { apiClient } from "@/lib/api/client";

export interface PushSubscriptionBody {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export const pushApi = {
  getPublicKey: () => apiClient.get<{ publicKey: string }>("/push/public-key"),
  subscribe: (body: PushSubscriptionBody) => apiClient.post<null>("/push/subscriptions", body),
  unsubscribe: (endpoint: string) => apiClient.delete<null>("/push/subscriptions", { data: { endpoint } }),
};
