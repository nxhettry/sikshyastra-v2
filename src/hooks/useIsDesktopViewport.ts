"use client";

import { useSyncExternalStore } from "react";

// Matches the breakpoint Tailwind's `md:` variant uses, so this stays in
// sync with the layouts that switch on it (e.g. AdminLayout's sidebar).
const DESKTOP_MEDIA_QUERY = "(min-width: 768px)";

const subscribe = (onChange: () => void) => {
  const mediaQueryList = window.matchMedia(DESKTOP_MEDIA_QUERY);
  mediaQueryList.addEventListener("change", onChange);
  return () => mediaQueryList.removeEventListener("change", onChange);
};

const getSnapshot = () => window.matchMedia(DESKTOP_MEDIA_QUERY).matches;

// Screen size is unknown during SSR/hydration; treat it as non-desktop until
// the client can measure the real viewport.
const getServerSnapshot = () => false;

export const useIsDesktopViewport = (): boolean =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
