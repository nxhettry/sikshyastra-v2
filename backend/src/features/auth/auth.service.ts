import bcrypt from "bcryptjs";
import { maintenanceError } from "../../lib/school-maintenance";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "crypto";
import { ForgotPasswordDto, LoginDto, ResetPasswordDto } from "./auth.dto";
import { authRepository } from "./auth.repo";
import { passwordResetTokenRepository } from "./password-reset-token.repo";
import { loginEventRepository } from "./login-event.repo";
import { rbacService } from "../rbac/rbac.service";
import { schoolFeatureService } from "../school-feature/school-feature.service";
import { runWithSchool } from "../../lib/tenant-context";
import prisma from "../../lib/prisma";
import { emailService } from "../../lib/email/email.service";
import { nextEligiblePasswordResetAt } from "../../lib/password-cooldown";

type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

const createServiceError = (
  message: string,
  statusCode: number,
  details?: unknown
): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const isLikelyBcryptHash = (value: string) => {
  return /^\$2[aby]\$\d{2}\$/.test(value);
};

const parseJwtExpiry = () => {
  const raw = process.env.JWT_EXPIRES_IN || "7d";
  return raw as jwt.SignOptions["expiresIn"];
};

const normalizeRole = (role: string) => role.trim().toLowerCase();
const normalizeSlug = (slug: string) => slug.trim().toLowerCase();

const RESET_TOKEN_TTL_MINUTES = 30;

const hashResetToken = (token: string) => createHash("sha256").update(token).digest("hex");

const frontendBaseUrl = () => (process.env.FRONTEND_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");

class AuthService {
  private async isPasswordValid(storedPassword: string, candidatePassword: string) {
    if (isLikelyBcryptHash(storedPassword)) {
      return bcrypt.compare(candidatePassword, storedPassword);
    }

    return storedPassword === candidatePassword;
  }

  async login(data: LoginDto, meta: { userAgent?: string } = {}) {
    // School resolution happens outside any tenant context — the slug IS
    // how the tenant context gets established for everything after this.
    const school = await authRepository.findSchoolBySlug(normalizeSlug(data.schoolSlug));

    if (!school || !school.isActive) {
      throw createServiceError("Invalid school code, username, or password", 401);
    }

    if (school.isMaintenance) throw maintenanceError();
    return runWithSchool(school.id, async () => {
      const existingUser = await authRepository.findByUsername(
        school.id,
        data.username.trim().toLowerCase()
      );

      if (!existingUser) {
        throw createServiceError("Invalid school code, username, or password", 401);
      }

      const isPasswordValid = await this.isPasswordValid(existingUser.password, data.password);
      if (!isPasswordValid) {
        throw createServiceError("Invalid school code, username, or password", 401);
      }

      if (!existingUser.isActive) {
        throw createServiceError("Your account is inactive", 403);
      }

      const normalizedRole = normalizeRole(existingUser.role);

      const jwtSecret = process.env.JWT_SECRET;
      if (!jwtSecret) {
        throw createServiceError("JWT_SECRET is not defined", 500);
      }

      const roleAccess = await rbacService.getEffectiveRoleAccess(school.id, normalizedRole);
      const enabledFeatures = await schoolFeatureService.getEnabledFeatureKeys(school.id);

      let classId: string | undefined;
      let sectionId: string | undefined;
      if (normalizedRole === "student") {
        const classInfo = await authRepository.findStudentClassInfo(existingUser.id);
        classId = classInfo?.classId ?? undefined;
        sectionId = classInfo?.sectionId ?? undefined;
      }

      const token = jwt.sign(
        {
          type: "school",
          userId: existingUser.id,
          schoolId: school.id,
          schoolSlug: school.slug,
          schoolName: school.schoolName,
          username: existingUser.username,
          fullname: existingUser.fullname,
          email: existingUser.email || "",
          phone: existingUser.phone,
          address: existingUser.address || "",
          biometricId: "",
          role: normalizedRole,
          permissions: roleAccess.permissions,
          features: enabledFeatures,
          appAccess: roleAccess.appAccess,
          classId,
          sectionId,
        },
        jwtSecret,
        {
          expiresIn: parseJwtExpiry(),
        }
      );

      const userResponse = {
        id: existingUser.id,
        schoolId: school.id,
        schoolSlug: school.slug,
        schoolName: school.schoolName,
        username: existingUser.username,
        fullname: existingUser.fullname,
        email: existingUser.email || "",
        phone: existingUser.phone,
        address: existingUser.address || "",
        biometricId: "",
        role: normalizedRole,
        permissions: roleAccess.permissions,
        features: enabledFeatures,
        appAccess: roleAccess.appAccess,
        isActive: existingUser.isActive,
        createdAt: existingUser.createdAt,
        updatedAt: existingUser.updatedAt,
      };

      // Activity tracking must never block or fail a login.
      await loginEventRepository
        .record(existingUser.id, normalizedRole, meta.userAgent)
        .catch((error: unknown) => console.error("Failed to record login event", error));

      return {
        userResponse,
        token,
      };
    });
  }

  // Always resolves without throwing (except on malformed input) regardless
  // of whether the school/identifier/email actually exist — a distinct
  // error here would let a caller enumerate valid usernames/emails per
  // school. The UI shows the same "check your email" message either way.
  async requestPasswordReset(data: ForgotPasswordDto) {
    const school = await authRepository.findSchoolBySlug(normalizeSlug(data.schoolSlug));
    if (!school || !school.isActive) return;
    if (school.isMaintenance) throw maintenanceError();

    await runWithSchool(school.id, async () => {
      const user = await authRepository.findByUsernameOrEmail(school.id, data.identifier.trim());
      if (!user || !user.email || !user.isActive) return;

      // In cooldown — silently skip. The controller always returns the same
      // generic message regardless, so this never leaks account state; it
      // also avoids spending an email send on a request we'd reject anyway.
      if (nextEligiblePasswordResetAt(user.lastPasswordResetAt)) return;

      const token = randomBytes(32).toString("hex");
      const tokenHash = hashResetToken(token);
      const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

      await passwordResetTokenRepository.invalidateActiveTokensForUser(user.id);
      await passwordResetTokenRepository.create({ userId: user.id, tokenHash, expiresAt });

      const resetLink = `${frontendBaseUrl()}/reset-password?token=${token}&school=${encodeURIComponent(school.slug)}`;

      await emailService.sendPasswordResetEmail({
        to: user.email,
        fullname: user.fullname,
        schoolName: school.schoolName,
        resetLink,
        expiresInMinutes: RESET_TOKEN_TTL_MINUTES,
      });
    });
  }

  async resetPasswordWithToken(data: ResetPasswordDto) {
    const school = await authRepository.findSchoolBySlug(normalizeSlug(data.schoolSlug));
    if (!school || !school.isActive) {
      throw createServiceError("Invalid or expired reset link", 400);
    }
    if (school.isMaintenance) throw maintenanceError();

    await runWithSchool(school.id, async () => {
      const tokenHash = hashResetToken(data.token);
      const resetToken = await passwordResetTokenRepository.findValidByTokenHash(tokenHash);

      if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
        throw createServiceError("Invalid or expired reset link", 400);
      }

      const passwordHash = await bcrypt.hash(data.newPassword, 10);

      await prisma.user.update({
        where: { id: resetToken.userId },
        data: { password: passwordHash, lastPasswordResetAt: new Date() },
      });

      await passwordResetTokenRepository.markUsed(resetToken.id);
      // A password change invalidates any other outstanding reset link for
      // this user (e.g. one issued moments earlier that's now stale).
      await passwordResetTokenRepository.invalidateActiveTokensForUser(resetToken.userId);
    });
  }
}

export { createServiceError };
export type { ServiceError };
export const authService = new AuthService();
