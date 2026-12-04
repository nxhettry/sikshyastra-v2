"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { PermissionKey } from "@/lib/rbac/config";
import { usePermission } from "@/hooks/usePermission";
import {
  resolveFirstAllowedSection,
  sectionLandingPath,
} from "@/lib/rbac/navAccess";

interface RequirePermissionProps {
  // ANY of these permissions grants access to the wrapped page.
  anyOf: readonly (PermissionKey | string)[];
  children: ReactNode;
}

// Page-level guard. If the user lacks access, redirect them to their first allowed
// section instead of showing a blank shell. Acts as a defense-in-depth layer in case
// the proxy/middleware is bypassed (e.g. client-side navigation that doesn't hit the proxy).
export const RequirePermission = ({ anyOf, children }: RequirePermissionProps) => {
  const router = useRouter();
  const { user, isLoading, hasAny } = usePermission();

  const allowed = !isLoading && user && hasAny(anyOf);

  useEffect(() => {
    if (isLoading || !user) return;
    if (allowed) return;

    const landingSection = resolveFirstAllowedSection(user.permissions);
    if (landingSection) {
      router.replace(sectionLandingPath[landingSection]);
    } else {
      router.replace("/unauthorized?reason=permission");
    }
  }, [allowed, isLoading, user, router]);

  if (isLoading || !user) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (!allowed) {
    // While redirect runs, show a tiny spinner so we don't flash protected content.
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return <>{children}</>;
};
