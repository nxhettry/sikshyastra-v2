"use client";

import type { ReactNode } from "react";
import type { PermissionKey } from "@/lib/rbac/config";
import { usePermission } from "@/hooks/usePermission";

interface PermissionGateProps {
  // ANY of these permissions allows the child to render. Empty array = always allowed.
  anyOf?: readonly (PermissionKey | string)[];
  // ALL of these must be present for the child to render.
  allOf?: readonly (PermissionKey | string)[];
  // Render this when the user lacks access. Omit to render nothing.
  fallback?: ReactNode;
  children: ReactNode;
}

// Renders children only when the current user satisfies the permission constraint.
// Used inline to gate buttons, menu items, table actions, etc.
export const PermissionGate = ({
  anyOf,
  allOf,
  fallback = null,
  children,
}: PermissionGateProps) => {
  const { hasAny, hasAll, isLoading } = usePermission();

  if (isLoading) return null;

  if (anyOf && anyOf.length > 0 && !hasAny(anyOf)) return <>{fallback}</>;
  if (allOf && allOf.length > 0 && !hasAll(allOf)) return <>{fallback}</>;

  return <>{children}</>;
};
