import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { pushApi } from "@/service/push/api";
import {
  createSubscription,
  getCurrentSubscription,
  getPermission,
  isPushSupported,
  needsHomeScreenInstall,
  toSubscriptionBody,
  type PushPermission,
} from "@/lib/push/browser";

export interface PushStatus {
  supported: boolean;
  needsInstall: boolean;
  permission: PushPermission;
  subscribed: boolean;
}

const PUSH_STATUS_KEY = ["push", "status"] as const;
const PUSH_KEY_KEY = ["push", "publicKey"] as const;

const readStatus = async (): Promise<PushStatus> => {
  const supported = isPushSupported();
  return {
    supported,
    needsInstall: needsHomeScreenInstall(),
    permission: getPermission(),
    subscribed: supported ? Boolean(await getCurrentSubscription()) : false,
  };
};

export function usePushNotifications() {
  const queryClient = useQueryClient();
  const [isWorking, setIsWorking] = useState(false);

  // Permission can change from browser settings, so re-read on focus.
  const statusQuery = useQuery({
    queryKey: PUSH_STATUS_KEY,
    queryFn: readStatus,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  });

  // A 503 here means the server has no VAPID keys; the UI then stays hidden.
  const keyQuery = useQuery({
    queryKey: PUSH_KEY_KEY,
    queryFn: pushApi.getPublicKey,
    staleTime: Infinity,
    retry: false,
    enabled: Boolean(statusQuery.data?.supported),
  });

  const publicKey = keyQuery.data?.publicKey;

  const refreshStatus = useCallback(
    () => queryClient.invalidateQueries({ queryKey: PUSH_STATUS_KEY }),
    [queryClient]
  );

  const enable = useCallback(async (): Promise<boolean> => {
    if (!isPushSupported() || !publicKey) return false;
    // requestPermission must be the first await so it stays inside the
    // user's tap — Safari rejects the request otherwise.
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      await refreshStatus();
      return false;
    }

    setIsWorking(true);
    try {
      const subscription = (await getCurrentSubscription()) ?? (await createSubscription(publicKey));
      await pushApi.subscribe(toSubscriptionBody(subscription));
      return true;
    } finally {
      setIsWorking(false);
      await refreshStatus();
    }
  }, [publicKey, refreshStatus]);

  const disable = useCallback(async () => {
    setIsWorking(true);
    try {
      const subscription = await getCurrentSubscription();
      if (!subscription) return;
      await pushApi.unsubscribe(subscription.endpoint).catch(() => undefined);
      await subscription.unsubscribe();
    } finally {
      setIsWorking(false);
      await refreshStatus();
    }
  }, [refreshStatus]);

  return {
    status: statusQuery.data,
    isReady: statusQuery.isSuccess && (!statusQuery.data.supported || !keyQuery.isPending),
    available: Boolean(publicKey),
    isWorking,
    enable,
    disable,
  };
}

// Re-registers an already-granted device with the server once per signed-in
// user, covering re-logins on the same phone and rows pruned server-side.
export function useSyncPushSubscription(userId: string | undefined, subscribed: boolean | undefined) {
  const syncedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!userId || !subscribed || syncedFor.current === userId) return;
    syncedFor.current = userId;
    void getCurrentSubscription()
      .then((subscription) => subscription && pushApi.subscribe(toSubscriptionBody(subscription)))
      .catch(() => {
        syncedFor.current = null;
      });
  }, [userId, subscribed]);
}
