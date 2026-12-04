import { pushApi } from "@/service/push/api";
import { getCurrentSubscription } from "./browser";

// Called on logout: stop routing this device's pushes to the departing user.
// The browser subscription is kept, so the next person to sign in on this
// device is re-registered by useSyncPushSubscription without a new prompt.
export const detachPushFromSession = async () => {
  try {
    const subscription = await Promise.race([
      getCurrentSubscription(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
    ]);
    if (subscription) await pushApi.unsubscribe(subscription.endpoint);
  } catch {
    // Never block logout on push cleanup.
  }
};
