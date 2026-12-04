import webpush from "web-push";

type VapidState = { publicKey: string } | null;

let cached: VapidState | undefined;

// Resolved on first use rather than at import time: env vars are loaded as a
// side effect of importing lib/prisma, which may happen after this module.
export const getVapid = (): VapidState => {
  if (cached !== undefined) return cached;

  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey) {
    console.warn("[push] VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY not set — push notifications are disabled.");
    cached = null;
    return cached;
  }

  const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:admin@sikshyastra.com";
  webpush.setVapidDetails(subject, publicKey, privateKey);
  cached = { publicKey };
  return cached;
};

export { webpush };
