import prisma from "../../lib/prisma";

const loginEventModel = (prisma as unknown as { loginEvent: any }).loginEvent;

export type DeviceKind = "mobile" | "tablet" | "desktop" | "unknown";

const USER_AGENT_MAX_LENGTH = 300;

export const deviceKindOf = (userAgent?: string | null): DeviceKind => {
  if (!userAgent) return "unknown";
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(userAgent)) return "tablet";
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(userAgent)) return "mobile";
  return "desktop";
};

class LoginEventRepository {
  /** Must run inside the school's tenant context; schoolId is injected there. */
  async record(userId: string, role: string, userAgent?: string | null) {
    return loginEventModel.create({
      data: {
        userId,
        role,
        device: deviceKindOf(userAgent),
        userAgent: userAgent ? userAgent.slice(0, USER_AGENT_MAX_LENGTH) : null,
      },
    });
  }
}

export const loginEventRepository = new LoginEventRepository();
