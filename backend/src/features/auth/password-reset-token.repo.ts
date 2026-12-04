import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";

class PasswordResetTokenRepository {
  // Only ever one live token per user — a fresh request supersedes any
  // outstanding one instead of letting multiple valid links accumulate.
  async invalidateActiveTokensForUser(userId: string) {
    await prisma.passwordResetToken.deleteMany({ where: { userId, usedAt: null } });
  }

  // Batched variant for bulk password changes — one query instead of one
  // per user.
  async invalidateActiveTokensForUsers(userIds: string[]) {
    if (userIds.length === 0) return;
    await prisma.passwordResetToken.deleteMany({ where: { userId: { in: userIds }, usedAt: null } });
  }

  async create(params: { userId: string; tokenHash: string; expiresAt: Date }) {
    return prisma.passwordResetToken.create({
      data: {
        schoolId: getCurrentSchoolId(),
        userId: params.userId,
        tokenHash: params.tokenHash,
        expiresAt: params.expiresAt,
      },
    });
  }

  async findValidByTokenHash(tokenHash: string) {
    return prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  }

  async markUsed(id: string) {
    await prisma.passwordResetToken.update({ where: { id }, data: { usedAt: new Date() } });
  }
}

export const passwordResetTokenRepository = new PasswordResetTokenRepository();
