import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";

export type StoredSubscription = { id: string; endpoint: string; p256dh: string; auth: string };

const subscriptionSelect = { id: true, endpoint: true, p256dh: true, auth: true } as const;

export const pushRepository = {
  // Endpoint is globally unique; a device switching accounts (or schools)
  // takes the row over instead of leaving a stale owner behind.
  upsert(userId: string, data: { endpoint: string; p256dh: string; auth: string; userAgent?: string }) {
    const schoolId = getCurrentSchoolId();
    return prisma.pushSubscription.upsert({
      where: { endpoint: data.endpoint },
      create: { schoolId, userId, ...data },
      update: { schoolId, userId, p256dh: data.p256dh, auth: data.auth, userAgent: data.userAgent },
      select: { id: true },
    });
  },

  deleteByEndpoint(userId: string, endpoint: string) {
    return prisma.pushSubscription.deleteMany({ where: { endpoint, userId } });
  },

  deleteByIds(ids: string[]) {
    if (ids.length === 0) return Promise.resolve({ count: 0 });
    return prisma.pushSubscription.deleteMany({ where: { id: { in: ids } } });
  },

  findForUsers(userIds: string[]) {
    return prisma.pushSubscription.findMany({
      where: { userId: { in: userIds }, user: { isActive: true } },
      select: subscriptionSelect,
    }) as Promise<StoredSubscription[]>;
  },

  findForActiveUsers(where: { roleIn?: string[]; roleNotIn?: string[]; excludeUserId?: string }) {
    return prisma.pushSubscription.findMany({
      where: {
        ...(where.excludeUserId ? { userId: { not: where.excludeUserId } } : {}),
        user: {
          isActive: true,
          ...(where.roleIn ? { role: { in: where.roleIn } } : {}),
          ...(where.roleNotIn ? { role: { notIn: where.roleNotIn } } : {}),
        },
      },
      select: subscriptionSelect,
    }) as Promise<StoredSubscription[]>;
  },
};
