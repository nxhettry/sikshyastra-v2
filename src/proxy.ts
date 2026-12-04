import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { verifyToken } from "@/lib/auth/token";
import { canAccessAdminPanel, canAccessSurface } from "@/lib/rbac/config";
import {
  adminPathFeatures,
  adminPathPermissions,
  resolveFirstAllowedSection,
  sectionLandingPath,
} from "@/lib/rbac/navAccess";
import { LANDING_PATH } from "@/lib/landing";

const publicPaths = [
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/school-status",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/sw.js",
  "/offline.html",
  "/api/auth/signup",
  "/api/public/",
  "/api/attendance/sync",
  "/api/platform/",
  "/manifest.json",
];

const publicPages = ["/login", "/unauthorized", "/forgot-password", "/reset-password"];

const PLATFORM_ACCESS_TOKEN_COOKIE = "platformAccessToken";

const normalizeRole = (role: string | undefined) =>
  typeof role === "string" ? role.trim().toLowerCase() : "";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const accessToken = request.cookies.get("accessToken")?.value;

  if (publicPaths.some((path) => pathname.startsWith(path))) {
    return NextResponse.next();
  }

  // Platform (super-admin) pages use a completely separate session — a
  // different cookie, no school/role/permission model — so they're handled
  // entirely apart from the school-tenant logic below.
  if (pathname.startsWith("/platform")) {
    const platformToken = request.cookies.get(PLATFORM_ACCESS_TOKEN_COOKIE)?.value;

    if (pathname === "/platform/login") {
      if (platformToken && (await verifyToken(platformToken))) {
        return NextResponse.redirect(new URL("/platform/schools", request.url));
      }
      return NextResponse.next();
    }

    if (!platformToken || !(await verifyToken(platformToken))) {
      return NextResponse.redirect(new URL("/platform/login", request.url));
    }

    return NextResponse.next();
  }

  if (pathname === "/maintenance" || pathname === LANDING_PATH) return NextResponse.next();

  // Logged-out visitors on the root URL see the marketing page; the app's
  // home stays at "/" for signed-in users.
  if (pathname === "/" && !(accessToken && (await verifyToken(accessToken)))) {
    return NextResponse.rewrite(new URL(LANDING_PATH, request.url));
  }

  if (!pathname.startsWith("/api/") && accessToken) {
    const session = await verifyToken(accessToken);
    if (session?.type === "school") {
      try {
        const base = (process.env.BACKEND_API_BASE_URL || process.env.BACKEND_API_URL || "http://localhost:8080").replace(/\/+$/, "");
        const response = await fetch(`${base}/api/auth/school-status`, {
          headers: { cookie: request.headers.get("cookie") || "" },
          cache: "no-store", signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error("Status unavailable");
        const body = await response.json();
        if (typeof body.data?.isMaintenance !== "boolean") throw new Error("Invalid status");
        if (body.data.isMaintenance) return NextResponse.redirect(new URL("/maintenance", request.url));
      } catch {
        return NextResponse.redirect(new URL("/maintenance", request.url));
      }
    }
  }

  if (publicPages.some((path) => pathname.startsWith(path))) {
    if (accessToken) {
      const payload = await verifyToken(accessToken);
      if (payload) {
        const role = normalizeRole(payload.role);
        const canAccessMobile = canAccessSurface(role, "mobile", payload.appAccess);
        const canAccessWeb = canAccessSurface(role, "web", payload.appAccess);

        if (!canAccessMobile && !canAccessWeb) {
          return NextResponse.redirect(new URL("/unauthorized", request.url));
        }

        // Prefer the mobile PWA whenever the user can use it (teaching staff land
        // there and reach the admin panel via an in-app button). Web-only roles
        // (accountant, librarian, admin) go straight to their first allowed section.
        let target: string;
        if (canAccessMobile) {
          target = "/";
        } else {
          const landingSection = resolveFirstAllowedSection(payload.permissions, payload.features);
          target = landingSection ? sectionLandingPath[landingSection] : "/admin";
        }
        return NextResponse.redirect(new URL(target, request.url));
      }
    }
    return NextResponse.next();
  }

  if (!accessToken) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const payload = await verifyToken(accessToken);

  if (!payload) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired token" },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const role = normalizeRole(payload.role);

  if (pathname.startsWith("/admin")) {
    if (!canAccessAdminPanel(role)) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }

    // Per-section permission gate. Find the most specific path prefix and ensure
    // the user has ANY of the required permissions. On miss, redirect them to their
    // first allowed section to avoid dead-ends.
    const matchedRule = adminPathPermissions.find((rule) =>
      pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)
    );

    if (matchedRule) {
      const granted = new Set(payload.permissions ?? []);
      const allowed = matchedRule.permissions.some((perm) => granted.has(perm));
      if (!allowed) {
        const landingSection = resolveFirstAllowedSection(payload.permissions, payload.features);
        const target = landingSection
          ? sectionLandingPath[landingSection]
          : "/unauthorized?reason=permission";
        return NextResponse.redirect(new URL(target, request.url));
      }
    }

    // Per-section feature gate. A school with the module toggled off is
    // redirected the same way as a missing permission — the sidebar already
    // hides it, this just closes the direct-navigation gap. Skipped entirely
    // for a token issued before feature-gating shipped (no `features` claim
    // at all) so existing sessions aren't locked out before their next
    // silent refresh — see buildRefreshedToken in user.service.ts.
    const matchedFeatureRule = payload.features
      ? adminPathFeatures.find((rule) =>
          pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)
        )
      : undefined;

    if (matchedFeatureRule) {
      const enabledFeatures = new Set(payload.features ?? []);
      const featureAllowed = matchedFeatureRule.features.some((feature) =>
        enabledFeatures.has(feature)
      );
      if (!featureAllowed) {
        const landingSection = resolveFirstAllowedSection(payload.permissions, payload.features);
        const target = landingSection
          ? sectionLandingPath[landingSection]
          : "/unauthorized?reason=feature";
        return NextResponse.redirect(new URL(target, request.url));
      }
    }
  }

  // Every non-API page outside /admin is part of the mobile PWA surface.
  // Web-only roles are pushed into the admin panel; users with no mobile
  // access and no web access are denied.
  if (!pathname.startsWith("/api/") && !pathname.startsWith("/admin")) {
    const canAccessMobile = canAccessSurface(role, "mobile", payload.appAccess);
    const canAccessWeb = canAccessSurface(role, "web", payload.appAccess);

    if (!canAccessMobile && canAccessWeb) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    if (!canAccessMobile) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-user-id", payload.userId);
  requestHeaders.set("x-user-role", role || payload.role);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/api/:path*",
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)).*)",
  ],
};
