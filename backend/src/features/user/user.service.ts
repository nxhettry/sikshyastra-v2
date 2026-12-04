import { Prisma } from "@prisma/client";

// `role` is a String column in the Prisma schema; the `UserRole` Postgres enum
// is only queried raw (see userRepository.listUserRoleEnumValues), so role
// values are plain strings at the type level.
type UserRole = string;
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import {
  BulkTeacherRowInput,
  CreateUserDto,
  ListUsersQueryDto,
  TokenPayloadDto,
  UpdateUserDto,
  tokenPayloadSchema,
} from "./user.dto";
import { resolveUserRoleValues, userRepository } from "./user.repo";
import { rbacService } from "../rbac/rbac.service";
import { TEACHING_ROLES } from "../rbac/rbac.config";
import { schoolFeatureService } from "../school-feature/school-feature.service";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { randomUUID } from "crypto";
import { emailService } from "../../lib/email/email.service";
import { cooldownMessage, nextEligiblePasswordResetAt } from "../../lib/password-cooldown";
import { getSchoolCalendarSystem } from "../../lib/calendar-system";
import { passwordResetTokenRepository } from "../auth/password-reset-token.repo";

type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

const createServiceError = (
  message: string,
  statusCode: number,
  details?: unknown,
): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const parseJwtExpiry = () => {
  const raw = process.env.JWT_EXPIRES_IN || "7d";
  return raw as jwt.SignOptions["expiresIn"];
};

// Sorted-string signature so we can compare two permission lists order-independently.
const signature = (values: string[]) => [...values].sort().join("|");

// If the JWT's embedded claims drift from the current effective role state
// (defaults changed, role override updated, etc.), sign a fresh token so the next
// request — including proxy.ts navigation — sees the live permissions. Returns null
// when no refresh is needed.
const buildRefreshedToken = (
  payload: TokenPayloadDto,
  freshPermissions: string[],
  freshAppAccess: string[],
  freshFeatures: string[],
): string | null => {
  const tokenPerms = payload.permissions ?? [];
  const tokenAppAccess = payload.appAccess ?? [];
  const tokenFeatures = payload.features ?? [];

  if (
    signature(tokenPerms) === signature(freshPermissions) &&
    signature(tokenAppAccess) === signature(freshAppAccess) &&
    signature(tokenFeatures) === signature(freshFeatures)
  ) {
    return null;
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) return null;

  return jwt.sign(
    {
      type: "school",
      userId: payload.userId,
      schoolId: payload.schoolId,
      schoolSlug: payload.schoolSlug,
      schoolName: payload.schoolName,
      username: payload.username,
      fullname: payload.fullname,
      email: payload.email,
      phone: payload.phone,
      address: payload.address,
      biometricId: payload.biometricId,
      role: payload.role,
      permissions: freshPermissions,
      features: freshFeatures,
      appAccess: freshAppAccess,
      classId: payload.classId,
      sectionId: payload.sectionId,
    },
    jwtSecret,
    { expiresIn: parseJwtExpiry() },
  );
};

class UserService {
  private normalizeOptionalString(value?: string | null) {
    if (value === undefined || value === null) {
      return undefined;
    }

    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  private async generateUniqueUsername(seed: string, excludeUserId?: string) {
    const base =
      seed
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "")
        .slice(0, 20) || "user";

    let counter = 0;
    while (counter < 1000) {
      const candidate = counter === 0 ? base : `${base}${counter}`;
      const existing = await userRepository.findByUsername(
        candidate,
        excludeUserId,
      );
      if (!existing) {
        return candidate;
      }
      counter += 1;
    }

    throw createServiceError("Unable to generate a unique username", 500);
  }

  private async resolveUserRoleValues(
    desiredRoles: string[],
    options?: { allowMissing?: boolean },
  ): Promise<UserRole[]> {
    return resolveUserRoleValues(desiredRoles, options) as Promise<UserRole[]>;
  }

  async createUser(data: CreateUserDto) {
    const email = data.email?.toLowerCase() || undefined;
    const biometricId = this.normalizeOptionalString(data.biometricId);
    const departmentId = this.normalizeOptionalString(data.departmentId);
    // Defaults to true so existing callers (which never send this field)
    // keep creating an account with credentials, unchanged.
    const createCredentials = data.createCredentials !== false;

    let username: string | undefined;
    let password: string | undefined;
    const requestedUsername = createCredentials
      ? this.normalizeOptionalString(data.username)?.toLowerCase()
      : undefined;

    if (createCredentials) {
      username = requestedUsername || (await this.generateUniqueUsername(data.fullname));
      password = data.password;
    }

    const existingUser = await userRepository.findByEmailOrPhone(
      email,
      data.phone,
    );

    if (existingUser) {
      throw createServiceError(
        "User with given email or phone already exists",
        409,
      );
    }

    if (requestedUsername && username) {
      const existingByUsername = await userRepository.findByUsername(username);
      if (existingByUsername) {
        throw createServiceError(
          "User with given username already exists",
          409,
        );
      }
    }

    if (biometricId) {
      const existingByBiometric =
        await userRepository.findByBiometricId(biometricId);
      if (existingByBiometric) {
        throw createServiceError(
          "User with given biometric ID already exists",
          409,
        );
      }
    }

    const newUser = await userRepository.create({
      ...data,
      email,
      username: username ?? null,
      password: password ?? null,
      biometricId,
      departmentId: departmentId || null,
    });

    return {
      id: newUser.id,
      username: newUser.username,
      fullname: newUser.fullname,
      email: newUser.email,
      role: newUser.role,
      hasCredentials: !!newUser.username,
      isActive: newUser.isActive,
      createdAt: newUser.createdAt,
    };
  }

  // Random, human-typeable password that satisfies the same complexity rule
  // enforced on admin-entered passwords (createUserSchema) — shown to the
  // admin exactly once by the controller, never stored in plaintext.
  private generateRandomPassword(): string {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnpqrstuvwxyz";
    const digits = "23456789";
    const all = upper + lower + digits;

    const pick = (source: string) => source[Math.floor(Math.random() * source.length)];

    const required = [pick(upper), pick(lower), pick(digits)];
    const rest = Array.from({ length: 7 }, () => pick(all));

    return [...required, ...rest].sort(() => Math.random() - 0.5).join("");
  }

  // Best-effort — a failed/missing email never blocks credential issuance,
  // since the password is also shown on-screen to the admin as a fallback.
  private async emailCredentials(user: { email: string | null; fullname: string }, username: string, password: string) {
    if (!user.email) return false;

    const school = await prisma.school.findUnique({
      where: { id: getCurrentSchoolId() },
      select: { schoolName: true },
    });

    return emailService.sendCredentialsIssuedEmail({
      to: user.email,
      fullname: user.fullname,
      schoolName: school?.schoolName || "Your School",
      username,
      password,
    });
  }

  // Shared by createCredentials/resetPassword — throws unless the caller
  // explicitly overrides a still-active cooldown. See password-cooldown.ts.
  private assertNotInCooldown(lastPasswordResetAt: Date | null, override: boolean) {
    const nextEligibleAt = nextEligiblePasswordResetAt(lastPasswordResetAt);
    if (!nextEligibleAt || override) return;

    throw createServiceError(cooldownMessage(nextEligibleAt), 409, {
      blocked: true,
      nextEligibleAt: nextEligibleAt.toISOString(),
    });
  }

  // Issues login credentials for a staff member created without them.
  // Returns the plaintext password exactly once — only the controller
  // response carries it, nothing persists it in plaintext.
  async createCredentials(userId: string, override = false) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw createServiceError("User not found", 404);
    }
    if (user.username) {
      throw createServiceError(
        "This user already has login credentials — use reset password instead",
        409,
      );
    }
    this.assertNotInCooldown(user.lastPasswordResetAt, override);

    const username = await this.generateUniqueUsername(user.fullname);
    const password = this.generateRandomPassword();
    const passwordHash = await bcrypt.hash(password, 10);

    await userRepository.updateCredentials(userId, username, passwordHash);
    await passwordResetTokenRepository.invalidateActiveTokensForUser(userId);
    const emailSent = await this.emailCredentials(user, username, password);

    return { username, password, emailSent, emailConfigured: emailService.isConfigured() };
  }

  // Generates a fresh password for a staff member who already has login
  // credentials. Username is unchanged.
  async resetPassword(userId: string, override = false) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw createServiceError("User not found", 404);
    }
    if (!user.username) {
      throw createServiceError(
        "This user has no login credentials yet — use create login instead",
        409,
      );
    }
    this.assertNotInCooldown(user.lastPasswordResetAt, override);

    const password = this.generateRandomPassword();
    const passwordHash = await bcrypt.hash(password, 10);

    await userRepository.updateCredentials(userId, user.username, passwordHash);
    await passwordResetTokenRepository.invalidateActiveTokensForUser(userId);
    const emailSent = await this.emailCredentials(user, user.username, password);

    return { username: user.username, password, emailSent, emailConfigured: emailService.isConfigured() };
  }

  // Self-service change by a user who already knows their current password —
  // unlike resetPassword/createCredentials this isn't subject to the 15-day
  // cooldown, since the user is proving identity themselves rather than an
  // admin overriding it on their behalf.
  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await userRepository.findById(userId);
    if (!user || !user.username || !user.password) {
      throw createServiceError("User not found", 404);
    }

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      throw createServiceError("Current password is incorrect", 401);
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await userRepository.updateCredentials(userId, user.username, passwordHash);
    await passwordResetTokenRepository.invalidateActiveTokensForUser(userId);
  }

  // Self-service reset by a logged-in user who forgot their current
  // password — the session already proves identity, so no current-password
  // check is needed here, unlike changePassword above.
  async forgetPassword(userId: string, newPassword: string) {
    const user = await userRepository.findById(userId);
    if (!user || !user.username || !user.password) {
      throw createServiceError("User not found", 404);
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await userRepository.updateCredentials(userId, user.username, passwordHash);
    await passwordResetTokenRepository.invalidateActiveTokensForUser(userId);
  }

  async getUsers(filters: ListUsersQueryDto) {
    const {
      type = "all",
      search = "",
      status = "all",
      page = 1,
      limit = 30,
    } = filters;

    const emptyResult = {
      users: [],
      pagination: {
        currentPage: page,
        totalPages: 0,
        totalCount: 0,
        limit,
        hasNext: false,
        hasPrev: false,
      },
    };

    const where: Prisma.UserWhereInput = {};

    if (type === "teacher") {
      const roles = await this.resolveUserRoleValues(TEACHING_ROLES, {
        allowMissing: true,
      });
      if (roles.length === 0) {
        return emptyResult;
      }
      where.role = { in: roles };
    } else if (type === "student") {
      const roles = await this.resolveUserRoleValues(["student"], {
        allowMissing: true,
      });
      if (roles.length === 0) {
        return emptyResult;
      }
      where.role = roles[0];
    } else if (type === "parent") {
      const roles = await this.resolveUserRoleValues(["parent"], {
        allowMissing: true,
      });
      if (roles.length === 0) {
        return emptyResult;
      }
      where.role = roles[0];
    } else if (type === "staff") {
      const rolesToExclude = await this.resolveUserRoleValues(
        ["student", "parent"],
        { allowMissing: true },
      );
      if (rolesToExclude.length > 0) {
        where.role = { notIn: rolesToExclude };
      }
    }

    if (status === "active") {
      where.isActive = true;
    } else if (status === "inactive") {
      where.isActive = false;
    }

    if (search) {
      where.OR = [
        { fullname: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { username: { contains: search, mode: "insensitive" } },
      ];
    }

    const skip = (page - 1) * limit;

    try {
      const [users, totalCount] = await Promise.all([
        userRepository.findMany(where, skip, limit),
        userRepository.count(where),
      ]);

      const totalPages = Math.ceil(totalCount / limit);

      return {
        users,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          limit,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      if ((error as ServiceError).statusCode) {
        throw error;
      }

      throw createServiceError("Failed to fetch users", 500, error);
    }
  }

  async updateUser(userId: string, data: UpdateUserDto) {
    const existingUser = await userRepository.findById(userId);

    if (!existingUser) {
      throw createServiceError("User not found", 404);
    }

    const normalizedEmail = data.email ? data.email.toLowerCase() : undefined;
    const normalizedUsername = this.normalizeOptionalString(
      data.username,
    )?.toLowerCase();
    const normalizedBiometricId = this.normalizeOptionalString(
      data.biometricId,
    );

    if (normalizedEmail) {
      const existingByEmail = await userRepository.findByEmail(
        normalizedEmail,
        userId,
      );
      if (existingByEmail) {
        throw createServiceError("User with given email already exists", 409);
      }
    }

    if (data.phone) {
      const existingByPhone = await userRepository.findByPhone(
        data.phone,
        userId,
      );
      if (existingByPhone) {
        throw createServiceError("User with given phone already exists", 409);
      }
    }

    if (normalizedUsername) {
      const existingByUsername = await userRepository.findByUsername(
        normalizedUsername,
        userId,
      );
      if (existingByUsername) {
        throw createServiceError(
          "User with given username already exists",
          409,
        );
      }
    }

    if (normalizedBiometricId) {
      const existingByBiometric = await userRepository.findByBiometricId(
        normalizedBiometricId,
        userId,
      );
      if (existingByBiometric) {
        throw createServiceError(
          "User with given biometric ID already exists",
          409,
        );
      }
    }

    const normalizedData: UpdateUserDto = {
      ...data,
      ...(normalizedEmail ? { email: normalizedEmail } : {}),
      ...(normalizedUsername !== undefined
        ? { username: normalizedUsername }
        : {}),
      ...(data.address !== undefined
        ? { address: this.normalizeOptionalString(data.address) || "" }
        : {}),
      ...(data.biometricId !== undefined
        ? { biometricId: normalizedBiometricId || "" }
        : {}),
    };

    if (normalizedData.address === "") {
      normalizedData.address = undefined;
    }

    if (normalizedData.biometricId === "") {
      normalizedData.biometricId = undefined;
    }

    // Unlike biometricId/address, an explicit empty departmentId means
    // "unassign from department" — a meaningful, common edit-form action —
    // so it's passed through as null instead of being dropped.
    const departmentId =
      data.departmentId !== undefined
        ? this.normalizeOptionalString(data.departmentId) || null
        : undefined;

    return userRepository.updateById(userId, { ...normalizedData, departmentId });
  }

  async deleteUser(userId: string) {
    const existingUser = await userRepository.findById(userId);
    if (!existingUser) {
      throw createServiceError("User not found", 404);
    }

    await userRepository.deleteById(userId);
    return { success: true };
  }

  async getCurrentUser(accessToken: string) {
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw createServiceError("JWT_SECRET is not defined", 500);
    }

    let payload: TokenPayloadDto;

    try {
      const verified = jwt.verify(accessToken, jwtSecret);
      const parsed = tokenPayloadSchema.safeParse(verified);
      if (!parsed.success) {
        throw new Error("Invalid or expired token");
      }
      payload = parsed.data;
    } catch {
      throw createServiceError("Invalid or expired token", 401);
    }

    if (
      !payload.phone ||
      !payload.address ||
      payload.biometricId === undefined
    ) {
      const user = await userRepository.findCurrentUserById(payload.userId);

      if (!user) {
        throw createServiceError("User not found", 404);
      }

      // Always resolve permissions/appAccess from the current effective role state.
      // Trusting the JWT's claims here makes the UI sidebar stale whenever defaults or
      // role overrides change — the user would have to log out to see new sections.
      const [roleAccess, enabledFeatures, calendarSystem] = await Promise.all([
        rbacService.getEffectiveRoleAccess(payload.schoolId, user.role),
        schoolFeatureService.getEnabledFeatureKeys(payload.schoolId),
        getSchoolCalendarSystem(payload.schoolId),
      ]);

      // Reconstruct a payload-like object so we can compare claims and silently refresh
      // the JWT if it has drifted from current state.
      const equivalentPayload: TokenPayloadDto = {
        ...payload,
        fullname: payload.fullname || user.fullname,
        email: payload.email || user.email || "",
        phone: payload.phone || user.phone,
        address: payload.address || user.address || "",
        biometricId: payload.biometricId || user.biometricId || "",
        role: user.role,
      };

      const refreshedToken = buildRefreshedToken(
        equivalentPayload,
        roleAccess.permissions,
        roleAccess.appAccess,
        enabledFeatures,
      );

      return {
        user: {
          id: user.id,
          schoolId: payload.schoolId,
          schoolSlug: payload.schoolSlug,
          schoolName: payload.schoolName,
          username: user.username,
          fullname: user.fullname,
          email: user.email || "",
          phone: user.phone,
          address: user.address || "",
          biometricId: user.biometricId || "",
          role: user.role,
          permissions: roleAccess.permissions,
          features: enabledFeatures,
          appAccess: roleAccess.appAccess,
          calendarSystem,
        },
        refreshedToken,
      };
    }

    // Same rationale as above — recompute, never trust the JWT-embedded claims.
    const [roleAccess, enabledFeatures, calendarSystem] = await Promise.all([
      rbacService.getEffectiveRoleAccess(payload.schoolId, payload.role),
      schoolFeatureService.getEnabledFeatureKeys(payload.schoolId),
      getSchoolCalendarSystem(payload.schoolId),
    ]);
    const refreshedToken = buildRefreshedToken(
      payload,
      roleAccess.permissions,
      roleAccess.appAccess,
      enabledFeatures,
    );

    return {
      user: {
        id: payload.userId,
        schoolId: payload.schoolId,
        schoolSlug: payload.schoolSlug,
        schoolName: payload.schoolName,
        username: payload.username,
        fullname: payload.fullname,
        email: payload.email,
        phone: payload.phone,
        address: payload.address,
        biometricId: payload.biometricId,
        role: payload.role,
        permissions: roleAccess.permissions,
        features: enabledFeatures,
        appAccess: roleAccess.appAccess,
        calendarSystem,
      },
      refreshedToken,
    };
  }

  // --- Teacher / Staff bulk upload ------------------------------------------
  private normalizeTeacherRole(value?: string) {
    if (!value) return null;
    return value.trim().toLowerCase();
  }

  private parseTeacherIsActive(value?: string) {
    if (!value) return true;
    const norm = value.trim().toLowerCase();
    if (["false", "0", "no", "n", "inactive", "disabled"].includes(norm)) return false;
    return true;
  }

  private async loadBulkTeacherContext(rows: BulkTeacherRowInput[]) {
    const phones = new Set<string>();
    const emails = new Set<string>();
    const usernames = new Set<string>();
    const biometricIds = new Set<string>();
    for (const row of rows) {
      if (row.phone) phones.add(row.phone);
      if (row.email) emails.add(row.email);
      if (row.username) usernames.add(row.username.toLowerCase());
      if (row.biometricId) biometricIds.add(row.biometricId);
    }

    const [departments, existingPhones, existingEmails, existingUsernames, existingBiometrics, existingPhonesByEmail] =
      await Promise.all([
        prisma.department.findMany({
          where: { isActive: true },
          select: { id: true, name: true },
        }),
        phones.size > 0
          ? prisma.user.findMany({ where: { phone: { in: [...phones] } }, select: { phone: true } })
          : Promise.resolve([] as Array<{ phone: string }>),
        emails.size > 0
          ? prisma.user.findMany({ where: { email: { in: [...emails] } }, select: { email: true } })
          : Promise.resolve([] as Array<{ email: string | null }>),
        prisma.$queryRawUnsafe(
          `SELECT LOWER("username") AS u FROM "User" WHERE "schoolId" = $1 AND "username" IS NOT NULL`,
          getCurrentSchoolId(),
        ) as Promise<Array<{ u: string | null }>>,
        biometricIds.size > 0
          ? prisma.user.findMany({
              where: { biometricId: { in: [...biometricIds] } },
              select: { biometricId: true },
            })
          : Promise.resolve([] as Array<{ biometricId: string | null }>),
        Promise.resolve([]),
      ]);

    const departmentByName = new Map<string, string>();
    for (const dept of departments as Array<{ id: string; name: string }>) {
      departmentByName.set(dept.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ""), dept.id);
    }

    void existingPhonesByEmail;

    return {
      departmentByName,
      existingPhones: new Set((existingPhones as Array<{ phone: string }>).map((r) => r.phone)),
      existingEmails: new Set(
        (existingEmails as Array<{ email: string | null }>)
          .map((r) => r.email)
          .filter((e): e is string => Boolean(e)),
      ),
      existingUsernames: new Set(
        (existingUsernames as Array<{ u: string | null }>)
          .map((r) => r.u)
          .filter((u): u is string => Boolean(u)),
      ),
      existingBiometrics: new Set(
        (existingBiometrics as Array<{ biometricId: string | null }>)
          .map((r) => r.biometricId)
          .filter((b): b is string => Boolean(b)),
      ),
      departmentRows: departments as Array<{ id: string; name: string }>,
    };
  }

  private async runBulkTeacherValidation(
    rows: BulkTeacherRowInput[],
  ) {
    const ctx = await this.loadBulkTeacherContext(rows);

    const ALLOWED_ROLES = new Set([
      "teacher",
      "principal",
      "admin",
      "coordinator",
      "viceprincipal",
      "accountant",
      "librarian",
      "director",
      "manager",
    ]);

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const USERNAME_REGEX = /^[a-z0-9._-]+$/i;
    const PHONE_REGEX = /^[0-9\+\-\s\(\)]+$/;

    const normalizeKey = (v: string) => v.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");

    const countOf = (selector: (r: BulkTeacherRowInput) => string | undefined) => {
      const counts = new Map<string, number>();
      for (const row of rows) {
        const raw = selector(row);
        if (!raw) continue;
        const key = raw.toLowerCase();
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      return counts;
    };
    const phoneCounts = countOf((r) => r.phone);
    const emailCounts = countOf((r) => r.email);
    const usernameCounts = countOf((r) => r.username);
    const biometricCounts = countOf((r) => r.biometricId);

    const results: Array<{
      rowNumber: number;
      valid: boolean;
      errors: Array<{ field: string; message: string }>;
      preview: Record<string, string | null>;
    }> = [];

    const validRows: Array<{
      rowNumber: number;
      fullname: string;
      phone: string;
      email: string | null;
      address: string | null;
      role: string;
      departmentId: string | null;
      departmentName: string | null;
      usernameOverride: string | null;
      passwordOverride: string | null;
      biometricId: string | null;
      isActive: boolean;
    }> = [];

    for (const row of rows) {
      const errors: Array<{ field: string; message: string }> = [];

      const fullname = row.fullname?.trim();
      if (!fullname || fullname.length < 2) {
        errors.push({ field: "fullname", message: "Full name is required (min 2 characters)" });
      } else if (fullname.length > 120) {
        errors.push({ field: "fullname", message: "Full name cannot exceed 120 characters" });
      }

      const phone = row.phone?.trim();
      if (!phone || phone.length < 7) {
        errors.push({ field: "phone", message: "Phone number is required (min 7 digits)" });
      } else {
        if (phone.length > 30) errors.push({ field: "phone", message: "Phone cannot exceed 30 characters" });
        if (!PHONE_REGEX.test(phone)) errors.push({ field: "phone", message: "Phone contains unsupported characters" });
        if (ctx.existingPhones.has(phone)) errors.push({ field: "phone", message: "Phone number is already registered" });
        if ((phoneCounts.get(phone.toLowerCase()) || 0) > 1) errors.push({ field: "phone", message: "Phone is duplicated within this upload" });
      }

      const email = row.email?.trim() ? row.email.trim() : undefined;
      if (email) {
        if (!EMAIL_REGEX.test(email)) errors.push({ field: "email", message: "Email address is invalid" });
        else {
          if (email.length > 120) errors.push({ field: "email", message: "Email cannot exceed 120 characters" });
          if (ctx.existingEmails.has(email)) errors.push({ field: "email", message: "Email is already in use" });
          if ((emailCounts.get(email.toLowerCase()) || 0) > 1) errors.push({ field: "email", message: "Email is duplicated within this upload" });
        }
      }

      const roleNorm = this.normalizeTeacherRole(row.role) || "";
      if (!roleNorm) {
        errors.push({ field: "role", message: "Role is required (teacher, principal, admin, coordinator, viceprincipal, accountant, librarian, director, manager)" });
      } else if (!ALLOWED_ROLES.has(roleNorm)) {
        errors.push({ field: "role", message: `Role "${row.role}" is not allowed. Use one of: ${[...ALLOWED_ROLES].join(", ")}` });
      }

      let departmentId: string | null = null;
      const deptName = row.departmentName?.trim() || null;
      if (deptName) {
        const norm = normalizeKey(deptName);
        const found = ctx.departmentByName.get(norm);
        if (found) {
          departmentId = found;
        } else {
          errors.push({ field: "departmentName", message: `Department "${deptName}" was not found` });
        }
      }

      if (row.username) {
        const u = row.username.trim();
        if (u.length < 3 || u.length > 60 || !USERNAME_REGEX.test(u)) {
          errors.push({ field: "username", message: "Username must be 3-60 chars (letters, numbers, . _ - only)" });
        } else {
          if (ctx.existingUsernames.has(u.toLowerCase())) errors.push({ field: "username", message: "Username is already in use" });
          if ((usernameCounts.get(u.toLowerCase()) || 0) > 1) errors.push({ field: "username", message: "Username is duplicated within this upload" });
        }
      }

      if (row.password) {
        const pwd = row.password;
        if (pwd.length < 8) errors.push({ field: "password", message: "Password must be at least 8 characters" });
        else if (pwd.length > 80) errors.push({ field: "password", message: "Password cannot exceed 80 characters" });
        else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(pwd)) {
          errors.push({ field: "password", message: "Password must contain at least one uppercase, one lowercase and one number" });
        }
      }

      if (row.biometricId) {
        const bio = row.biometricId.trim();
        if (bio.length > 120) errors.push({ field: "biometricId", message: "Biometric ID cannot exceed 120 characters" });
        else {
          if (ctx.existingBiometrics.has(bio)) errors.push({ field: "biometricId", message: "Biometric ID is already in use" });
          if ((biometricCounts.get(bio.toLowerCase()) || 0) > 1) errors.push({ field: "biometricId", message: "Biometric ID is duplicated within this upload" });
        }
      }

      if (row.address && row.address.length > 300) {
        errors.push({ field: "address", message: "Address cannot exceed 300 characters" });
      }

      // isActive parsing is lenient — no error, just coerced

      const valid = errors.length === 0;
      results.push({
        rowNumber: row.rowNumber,
        valid,
        errors,
        preview: {
          fullname: fullname ?? null,
          phone: phone ?? null,
          email: email ?? null,
          role: row.role ?? null,
          departmentName: deptName,
        },
      });

      if (valid) {
        validRows.push({
          rowNumber: row.rowNumber,
          fullname: fullname!,
          phone: phone!,
          email: email || null,
          address: row.address?.trim() || null,
          role: roleNorm,
          departmentId,
          departmentName: deptName,
          usernameOverride: row.username?.trim() || null,
          passwordOverride: row.password || null,
          biometricId: row.biometricId?.trim() || null,
          isActive: this.parseTeacherIsActive(row.isActive),
        });
      }
    }

    const summary = {
      total: rows.length,
      valid: validRows.length,
      invalid: rows.length - validRows.length,
    };

    return { results, validRows, summary, ctx };
  }

  async validateBulkTeachers(rows: BulkTeacherRowInput[]) {
    const { results, summary } = await this.runBulkTeacherValidation(rows);
    return { rows: results, summary };
  }

  async commitBulkTeachers(rows: BulkTeacherRowInput[], actorId: string) {
    const schoolId = getCurrentSchoolId();

    return prisma.$transaction(async (tx: any) => {
      const { results, validRows, summary } = await this.runBulkTeacherValidation(
        rows,
      );

      if (summary.invalid > 0) {
        throw createServiceError("Some rows failed validation. Fix them and re-upload.", 422, {
          rows: results.filter((r) => !r.valid),
          summary,
        });
      }

      // Re-check uniqueness inside transaction against fresh DB state (avoid races)
      // and build username pool including existing lowercased usernames
      const existingUsernameRows = (await tx.$queryRawUnsafe(
        `SELECT LOWER("username") AS u FROM "User" WHERE "schoolId" = $1 AND "username" IS NOT NULL`,
        schoolId,
      )) as Array<{ u: string | null }>;
      const usernamePool = new Set(
        existingUsernameRows.map((r) => r.u).filter((u): u is string => Boolean(u)),
      );

      const prepared = validRows.map((row) => {
        let username = row.usernameOverride?.toLowerCase() || null;
        if (!username) {
          const base =
            row.fullname
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "")
              .slice(0, 20) || "user";
          let counter = 0;
          let candidate = base;
          while (usernamePool.has(candidate.toLowerCase())) {
            counter += 1;
            candidate = `${base}${counter}`;
          }
          username = candidate;
        } else {
          // Ensure generated lower case but keep original validation
          username = username.toLowerCase();
        }
        usernamePool.add(username.toLowerCase());

        const plainPassword = row.passwordOverride || this.generateRandomPassword();

        return {
          rowNumber: row.rowNumber,
          userId: randomUUID(),
          fullname: row.fullname,
          email: row.email ? row.email.toLowerCase() : null,
          phone: row.phone,
          address: row.address,
          role: row.role,
          departmentId: row.departmentId,
          username,
          plainPassword,
          autoGenerated: !row.passwordOverride,
          biometricId: row.biometricId,
          isActive: row.isActive,
        };
      });

      const hashes = await Promise.all(prepared.map((p) => bcrypt.hash(p.plainPassword, 10)));

      const fullUserParams: unknown[] = [];
      const fullUserValues = prepared
        .map((p, index) => {
          const b = index * 14;
          fullUserParams.push(
            p.userId, // 1
            p.fullname, // 2
            p.email, // 3
            p.phone, // 4
            p.address, // 5
            p.username, // 6
            hashes[index], // 7
            p.role, // 8
            p.isActive, // 9
            new Date(), // 10
            new Date(), // 11
            schoolId, // 12
            p.biometricId, // 13
            p.departmentId, // 14
          );
          return `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5}, $${b + 6}, $${b + 7}, $${b + 8}, $${b + 9}, $${b + 10}, $${b + 11}, $${b + 12}, $${b + 13}, $${b + 14})`;
        })
        .join(", ");

      await tx.$executeRawUnsafe(
        `INSERT INTO "User" ("id", "fullname", "email", "phone", "address", "username", "password", "role", "isActive", "createdAt", "updatedAt", "schoolId", "biometricId", "departmentId") VALUES ${fullUserValues}`,
        ...fullUserParams,
      );

      return {
        created: prepared.length,
        credentials: prepared.map((p) => ({
          rowNumber: p.rowNumber,
          fullname: p.fullname,
          username: p.username,
          password: p.plainPassword,
          autoGenerated: p.autoGenerated,
        })),
      };
    });
  }
}

export { createServiceError };
export type { ServiceError };
export const userService = new UserService();
