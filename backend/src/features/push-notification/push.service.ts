import { getVapid, webpush } from "./push.config";
import { pushRepository, StoredSubscription } from "./push.repo";
import { PushPayload, SubscribeInput } from "./push.dto";

// Web Push services rate-limit bursts; sending in modest batches keeps a
// school-wide notice from tripping that while still finishing quickly.
const SEND_BATCH_SIZE = 50;
const PUSH_TTL_SECONDS = 24 * 60 * 60;
const GONE_STATUS_CODES = new Set([404, 410]);

const NON_STAFF_ROLES = ["teacher", "student", "parent", "guardian"];

// Inverse of the frontend's roleToAudience(): which user roles a notice
// audience reaches. `null` means everyone.
const audienceRoleFilter = (audiences: string[]) => {
  if (audiences.includes("all")) return null;

  const roleIn = new Set<string>();
  if (audiences.includes("teachers")) roleIn.add("teacher");
  if (audiences.includes("students")) roleIn.add("student");
  if (audiences.includes("parents")) {
    roleIn.add("parent");
    roleIn.add("guardian");
  }

  return { roleIn: Array.from(roleIn), includeStaff: audiences.includes("staff") };
};

class PushService {
  getPublicKey() {
    return getVapid()?.publicKey ?? null;
  }

  subscribe(userId: string, input: SubscribeInput, userAgent?: string) {
    return pushRepository.upsert(userId, {
      endpoint: input.endpoint,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      userAgent: userAgent?.slice(0, 500),
    });
  }

  unsubscribe(userId: string, endpoint: string) {
    return pushRepository.deleteByEndpoint(userId, endpoint);
  }

  async sendToAudiences(audiences: string[], payload: PushPayload, excludeUserId?: string) {
    if (!getVapid()) return;

    const filter = audienceRoleFilter(audiences);
    let subscriptions: StoredSubscription[];
    if (!filter) {
      subscriptions = await pushRepository.findForActiveUsers({ excludeUserId });
    } else {
      const [byRole, staff] = await Promise.all([
        filter.roleIn.length > 0
          ? pushRepository.findForActiveUsers({ roleIn: filter.roleIn, excludeUserId })
          : Promise.resolve([]),
        filter.includeStaff
          ? pushRepository.findForActiveUsers({ roleNotIn: NON_STAFF_ROLES, excludeUserId })
          : Promise.resolve([]),
      ]);
      subscriptions = [...byRole, ...staff];
    }

    await this.deliver(subscriptions, payload);
  }

  async sendToUsers(userIds: string[], payload: PushPayload) {
    if (!getVapid() || userIds.length === 0) return;
    await this.deliver(await pushRepository.findForUsers(userIds), payload);
  }

  private async deliver(subscriptions: StoredSubscription[], payload: PushPayload) {
    const body = JSON.stringify(payload);
    const expired: string[] = [];

    for (let i = 0; i < subscriptions.length; i += SEND_BATCH_SIZE) {
      const batch = subscriptions.slice(i, i + SEND_BATCH_SIZE);
      const results = await Promise.allSettled(
        batch.map((sub) =>
          webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            body,
            { TTL: PUSH_TTL_SECONDS, urgency: "normal" }
          )
        )
      );

      results.forEach((result, index) => {
        if (result.status === "fulfilled") return;
        const statusCode = (result.reason as { statusCode?: number })?.statusCode;
        if (statusCode && GONE_STATUS_CODES.has(statusCode)) expired.push(batch[index].id);
        else console.error("[push] delivery failed", statusCode ?? result.reason);
      });
    }

    await pushRepository.deleteByIds(expired);
  }
}

export const pushService = new PushService();
