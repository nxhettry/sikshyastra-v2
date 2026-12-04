import { PERMISSION_KEYS, type PermissionKey } from "./config";

export interface RbacUserShape {
  role?: string | null;
  permissions?: string[] | null;
}

const toSet = (perms?: string[] | null) => new Set(perms ?? []);

// Returns true if the user owns ANY of the supplied permission keys.
// Used everywhere we want "user can access this section/action" semantics.
export const hasAnyPermission = (
  user: RbacUserShape | null | undefined,
  required: readonly PermissionKey[] | readonly string[]
): boolean => {
  if (!user) return false;
  if (required.length === 0) return true;
  const granted = toSet(user.permissions);
  return required.some((perm) => granted.has(perm));
};

// Returns true if the user owns ALL supplied permission keys.
// Used when an action genuinely needs more than one grant.
export const hasAllPermissions = (
  user: RbacUserShape | null | undefined,
  required: readonly PermissionKey[] | readonly string[]
): boolean => {
  if (!user) return false;
  if (required.length === 0) return true;
  const granted = toSet(user.permissions);
  return required.every((perm) => granted.has(perm));
};

export const hasPermission = (
  user: RbacUserShape | null | undefined,
  permission: PermissionKey | string
): boolean => {
  if (!user) return false;
  return toSet(user.permissions).has(permission);
};

// Helper used by RolesPermissionsPanel + sanity assertions.
export const isManagedPermissionKey = (key: string): key is PermissionKey =>
  (PERMISSION_KEYS as readonly string[]).includes(key);
