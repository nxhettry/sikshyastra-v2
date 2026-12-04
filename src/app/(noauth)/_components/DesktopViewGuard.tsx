"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useIsDesktopViewport } from "@/hooks/useIsDesktopViewport";
import { hasDualAppAccess } from "@/lib/rbac/config";
import { hasMobileViewOverride } from "@/lib/mobileView";

// Dual-access roles (principal/viceprincipal/coordinator) land on the mobile
// PWA by default, but on a desktop-sized screen they should see the admin
// dashboard instead — the mobile shell is only meant for actual phones. This
// runs on every page under the (noauth) route group so it applies whether
// they arrive via login, a bookmark, or the PWA icon, not just at sign-in.
export function DesktopViewGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const isDesktopViewport = useIsDesktopViewport();
  const router = useRouter();

  const shouldRedirectToAdmin =
    !isLoading &&
    !!user &&
    isDesktopViewport &&
    hasDualAppAccess(user.role, user.appAccess) &&
    !hasMobileViewOverride();

  useEffect(() => {
    if (shouldRedirectToAdmin) {
      router.replace("/admin");
    }
  }, [shouldRedirectToAdmin, router]);

  return <>{children}</>;
}
