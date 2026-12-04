"use client";

import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { LANDING_PATH, LANDING_SEGMENT } from "@/lib/landing";

// When the proxy rewrites "/" onto the landing page the browser pathname stays
// "/", so the rendered route segment is the reliable signal.
export function useIsLandingRoute() {
  const pathname = usePathname();
  const segment = useSelectedLayoutSegment();
  return pathname === LANDING_PATH || segment === LANDING_SEGMENT;
}
