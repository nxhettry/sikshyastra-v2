import prisma from "../../lib/prisma";
import { UserRole } from "./rbac.config";

const rolePermissionModel = (prisma as unknown as { rolePermission: any }).rolePermission;

export type OverrideRecord = {
  role: UserRole;
  permissions: string[];
  appAccess: string[];
  updatedAt: Date;
  updatedBy: string;
};

class RbacRepository {
  // Raw SQL bypasses the tenant-scoping Prisma extension, so schoolId is
  // filtered by hand here.
  async findAllOverrides(schoolId: string) {
    const rows = await prisma.$queryRawUnsafe<
      Array<{
        role: string;
        permissions: string[];
        appAccess: string[];
        updatedAt: Date;
        updatedBy: string;
      }>
    >(
      `
      SELECT
        LOWER("role"::text) AS "role",
        "permissions",
        "appAccess",
        "updatedAt",
        "updatedBy"
      FROM "RolePermission"
      WHERE "schoolId" = $1
    `,
      schoolId
    );

    return rows as OverrideRecord[];
  }

  async findOverrideByRole(schoolId: string, role: UserRole) {
    const rows = await prisma.$queryRawUnsafe<
      Array<{
        role: string;
        permissions: string[];
        appAccess: string[];
        updatedAt: Date;
        updatedBy: string;
      }>
    >(
      `
        SELECT
          LOWER("role"::text) AS "role",
          "permissions",
          "appAccess",
          "updatedAt",
          "updatedBy"
        FROM "RolePermission"
        WHERE "schoolId" = $1 AND LOWER("role"::text) = LOWER($2)
        LIMIT 1
      `,
      schoolId,
      role
    );

    return (rows[0] as OverrideRecord | undefined) ?? null;
  }

  async deleteOverrideByRole(schoolId: string, role: UserRole) {
    await rolePermissionModel.deleteMany({
      where: { schoolId, role },
    });
  }

  async upsertOverride(data: {
    schoolId: string;
    role: UserRole;
    permissions: string[];
    appAccess: string[];
    updatedBy: string;
  }) {
    return rolePermissionModel.upsert({
      where: {
        schoolId_role: { schoolId: data.schoolId, role: data.role },
      },
      create: {
        schoolId: data.schoolId,
        role: data.role,
        permissions: data.permissions,
        appAccess: data.appAccess,
        updatedBy: data.updatedBy,
      },
      update: {
        permissions: data.permissions,
        appAccess: data.appAccess,
        updatedBy: data.updatedBy,
      },
      select: {
        role: true,
        permissions: true,
        appAccess: true,
        updatedAt: true,
        updatedBy: true,
      },
    }) as Promise<OverrideRecord>;
  }
}

export const rbacRepository = new RbacRepository();
