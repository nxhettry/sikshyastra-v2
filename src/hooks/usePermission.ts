"use client";

import { useMemo } from "react";
import { useAuth } from "./useAuth";
import type { PermissionKey } from "@/lib/rbac/config";
import {
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
} from "@/lib/rbac/permissions";

interface UsePermissionResult {
  user: ReturnType<typeof useAuth>["user"];
  isLoading: boolean;
  has: (permission: PermissionKey | string) => boolean;
  hasAny: (permissions: readonly (PermissionKey | string)[]) => boolean;
  hasAll: (permissions: readonly (PermissionKey | string)[]) => boolean;
}

// Stable wrapper around AuthContext that exposes permission helpers.
// Memoizes the helpers so consumers can use them in dependency arrays safely.
export const usePermission = (): UsePermissionResult => {
  const { user, isLoading } = useAuth();

  return useMemo(
    () => ({
      user,
      isLoading,
      has: (permission) => hasPermission(user, permission),
      hasAny: (permissions) => hasAnyPermission(user, permissions),
      hasAll: (permissions) => hasAllPermissions(user, permissions),
    }),
    [user, isLoading]
  );
};
