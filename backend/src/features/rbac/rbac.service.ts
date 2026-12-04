import {
  AppSurface,
  PermissionKey,
  USER_ROLES,
  UserRole,
  getDefaultAppAccessForRole,
  getDefaultPermissionsForRole,
  isAppSurface,
  isKnownRole,
  isPermissionKey,
} from "./rbac.config";
import { OverrideRecord, rbacRepository } from "./rbac.repo";

export type ServiceError = Error & {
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

export interface RolePermissionMatrixItem {
  role: UserRole;
  defaultPermissions: PermissionKey[];
  effectivePermissions: PermissionKey[];
  defaultAppAccess: AppSurface[];
  effectiveAppAccess: AppSurface[];
  isOverridden: boolean;
  updatedAt?: Date;
  updatedBy?: string;
}

interface UpdateRolePermissionsPayload {
  role: string;
  permissions?: string[];
  appAccess?: string[];
  resetToDefault?: boolean;
  updatedBy: string;
}

const unique = (items: string[]) => Array.from(new Set(items));

const sanitizePermissions = (permissions: string[] = []): PermissionKey[] => {
  return unique(permissions).filter(isPermissionKey);
};

const sanitizeAppAccess = (appAccess: string[] = []): AppSurface[] => {
  return unique(appAccess).filter(isAppSurface);
};

const toMap = (overrides: OverrideRecord[]) => {
  const map = new Map<UserRole, OverrideRecord>();
  overrides.forEach((override) => map.set(override.role, override));
  return map;
};

const buildMatrixItem = (
  role: UserRole,
  override?: OverrideRecord
): RolePermissionMatrixItem => {
  const defaultPermissions = getDefaultPermissionsForRole(role);
  const defaultAppAccess = getDefaultAppAccessForRole(role);

  if (role === "principal") {
    return {
      role,
      defaultPermissions,
      effectivePermissions: defaultPermissions,
      defaultAppAccess,
      effectiveAppAccess: defaultAppAccess,
      isOverridden: false,
    };
  }

  if (!override) {
    return {
      role,
      defaultPermissions,
      effectivePermissions: defaultPermissions,
      defaultAppAccess,
      effectiveAppAccess: defaultAppAccess,
      isOverridden: false,
    };
  }

  return {
    role,
    defaultPermissions,
    effectivePermissions: sanitizePermissions(override.permissions),
    defaultAppAccess,
    effectiveAppAccess: sanitizeAppAccess(override.appAccess),
    isOverridden: true,
    updatedAt: override.updatedAt,
    updatedBy: override.updatedBy,
  };
};

class RbacService {
  async getRolePermissionMatrix(schoolId: string): Promise<RolePermissionMatrixItem[]> {
    const overrides = await rbacRepository.findAllOverrides(schoolId);
    const overrideMap = toMap(overrides);

    return USER_ROLES.map((role) => buildMatrixItem(role, overrideMap.get(role)));
  }

  async updateRolePermissions(schoolId: string, payload: UpdateRolePermissionsPayload) {
    if (!isKnownRole(payload.role)) {
      throw createServiceError("Invalid role", 400);
    }

    if (payload.role === "principal") {
      throw createServiceError(
        "Principal role is always full access and cannot be modified",
        400
      );
    }

    if (payload.resetToDefault) {
      await rbacRepository.deleteOverrideByRole(schoolId, payload.role);
      return this.getRolePermissionsByRole(schoolId, payload.role);
    }

    const existingOverride = await rbacRepository.findOverrideByRole(schoolId, payload.role);

    const defaultPermissions = getDefaultPermissionsForRole(payload.role);
    const defaultAppAccess = getDefaultAppAccessForRole(payload.role);

    const requestedPermissions = payload.permissions ?? undefined;
    const requestedAppAccess = payload.appAccess ?? undefined;

    const invalidPermissions =
      requestedPermissions?.filter((permission) => !isPermissionKey(permission)) ?? [];
    const invalidAppAccess =
      requestedAppAccess?.filter((surface) => !isAppSurface(surface)) ?? [];

    if (invalidPermissions.length > 0) {
      throw createServiceError(`Invalid permissions: ${invalidPermissions.join(", ")}`, 400);
    }

    if (invalidAppAccess.length > 0) {
      throw createServiceError(
        `Invalid app access values: ${invalidAppAccess.join(", ")}`,
        400
      );
    }

    const nextPermissions = sanitizePermissions(
      requestedPermissions ?? existingOverride?.permissions ?? defaultPermissions
    );
    const nextAppAccess = sanitizeAppAccess(
      requestedAppAccess ?? existingOverride?.appAccess ?? defaultAppAccess
    );

    await rbacRepository.upsertOverride({
      schoolId,
      role: payload.role,
      permissions: nextPermissions,
      appAccess: nextAppAccess,
      updatedBy: payload.updatedBy,
    });

    return this.getRolePermissionsByRole(schoolId, payload.role);
  }

  async getRolePermissionsByRole(
    schoolId: string,
    role: UserRole
  ): Promise<RolePermissionMatrixItem> {
    const override = await rbacRepository.findOverrideByRole(schoolId, role);
    return buildMatrixItem(role, override ?? undefined);
  }

  async getEffectiveRoleAccess(schoolId: string, role: string) {
    if (!isKnownRole(role)) {
      return {
        permissions: [] as PermissionKey[],
        appAccess: [] as AppSurface[],
      };
    }

    const matrixItem = await this.getRolePermissionsByRole(schoolId, role);
    return {
      permissions: matrixItem.effectivePermissions,
      appAccess: matrixItem.effectiveAppAccess,
    };
  }

  async roleHasPermission(schoolId: string, role: string, permission: PermissionKey) {
    const roleAccess = await this.getEffectiveRoleAccess(schoolId, role);
    return roleAccess.permissions.includes(permission);
  }
}

export { createServiceError };
export const rbacService = new RbacService();
