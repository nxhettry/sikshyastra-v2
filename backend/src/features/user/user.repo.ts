import { Prisma } from "@prisma/client";
import { CreateUserDto, UpdateUserDto } from "./user.dto";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";

type ServiceError = Error & { statusCode?: number; details?: unknown };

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

// Resolves role names against the live Postgres `UserRole` enum (case-insensitive),
// so callers never hardcode a role's exact casing. Shared by user.service.ts (staff/
// student/parent listing) and dashboard.service.ts (staff counts) — both need the
// same "which roles count as staff" answer, and must never drift from each other.
export const resolveUserRoleValues = async (
  desiredRoles: string[],
  options?: { allowMissing?: boolean },
): Promise<string[]> => {
  if (desiredRoles.length === 0) {
    return [];
  }

  const enumValues = await userRepository.listUserRoleEnumValues();

  if (enumValues.length === 0) {
    return desiredRoles;
  }

  const allowMissing = options?.allowMissing ?? false;
  const resolved: string[] = [];
  const missing: string[] = [];

  for (const desiredRole of desiredRoles) {
    const exact = enumValues.find((value) => value === desiredRole);
    if (exact) {
      resolved.push(exact);
      continue;
    }

    const caseInsensitive = enumValues.find(
      (value) => value.toLowerCase() === desiredRole.toLowerCase(),
    );
    if (caseInsensitive) {
      resolved.push(caseInsensitive);
      continue;
    }

    missing.push(desiredRole);
  }

  if (missing.length > 0 && !allowMissing) {
    throw createServiceError(
      `The database user-role enum does not contain a '${missing[0]}' value`,
      500,
    );
  }

  if (missing.length > 0 && allowMissing) {
    console.warn("UserRole enum missing values; skipping filter:", missing);
  }

  return resolved;
};

class UserRepository {
  async findByEmailOrPhone(email: string | undefined, phone: string) {
    return prisma.user.findFirst({
      where: {
        OR: [{ phone }, ...(email ? [{ email }] : [])],
      },
    });
  }

  async create(
    data: Omit<CreateUserDto, "username" | "password" | "departmentId"> & {
      username: string | null;
      password: string | null;
      email?: string;
      departmentId?: string | null;
    },
  ) {
    return prisma.user.create({
      data: {
        schoolId: getCurrentSchoolId(),
        fullname: data.fullname,
        email: data.email,
        phone: data.phone,
        address: data.address || null,
        role: data.role,
        isActive: data.isActive ?? true,
        username: data.username,
        password: data.password,
        biometricId: data.biometricId || null,
        departmentId: data.departmentId || null,
      },
    });
  }

  async findByEmail(email: string, excludeId?: string) {
    return prisma.user.findFirst({
      where: {
        email,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: {
        id: true,
      },
    });
  }

  async findByPhone(phone: string, excludeId?: string) {
    return prisma.user.findFirst({
      where: {
        phone,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: {
        id: true,
      },
    });
  }

  async findByUsername(username: string, excludeId?: string) {
    return prisma.user.findFirst({
      where: {
        username: {
          equals: username,
          mode: "insensitive",
        },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: {
        id: true,
      },
    });
  }

  async findByBiometricId(biometricId: string, excludeId?: string) {
    return prisma.user.findFirst({
      where: {
        biometricId,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: {
        id: true,
      },
    });
  }

  async listUserRoleEnumValues() {
    const rows = (await prisma.$queryRawUnsafe(`
      SELECT enumlabel AS "label"
      FROM pg_enum e
      JOIN pg_type t ON e.enumtypid = t.oid
      WHERE t.typname = 'UserRole'
      ORDER BY enumsortorder
    `)) as Array<{ label: string | null }>;

    if (!Array.isArray(rows) || rows.length === 0) {
      return [];
    }

    return rows
      .map((row) => (row && typeof row.label === "string" ? row.label : null))
      .filter((label): label is string => Boolean(label));
  }

  async findMany(where: Prisma.UserWhereInput, skip: number, take: number) {
    return prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      select: {
        id: true,
        username: true,
        fullname: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        departmentId: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  async count(where: Prisma.UserWhereInput) {
    return prisma.user.count({ where });
  }

  async findById(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
    });
  }

  async updateCredentials(userId: string, username: string, passwordHash: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { username, password: passwordHash, lastPasswordResetAt: new Date() },
      select: { id: true, username: true },
    });
  }

  async updateById(
    userId: string,
    data: Omit<UpdateUserDto, "departmentId"> & { departmentId?: string | null },
  ) {
    return prisma.user.update({
      where: { id: userId },
      data,
    });
  }

  async deleteById(userId: string) {
    return prisma.user.delete({
      where: { id: userId },
    });
  }

  async findCurrentUserById(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        fullname: true,
        email: true,
        phone: true,
        address: true,
        biometricId: true,
        role: true,
      },
    });
  }
}

export const userRepository = new UserRepository();
