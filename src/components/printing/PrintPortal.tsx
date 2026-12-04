"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { waitForPrintReady } from "@/lib/print-when-ready";

/**
 * Drives a print through an off-screen portal. The portal stays mounted from
 * the first print request until the owning dialog closes, so a non-blocking
 * window.print() (Safari, some Chrome paths) never snapshots an unmounted,
 * blank document.
 */
export function usePrintPortal(open: boolean) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [request, setRequest] = useState(0);
  const [isPreparing, setIsPreparing] = useState(false);

  useEffect(() => {
    if (!request) return;
    let cancelled = false;
    (async () => {
      const root = rootRef.current;
      if (root) await waitForPrintReady(root);
      if (cancelled) return;
      setIsPreparing(false);
      if (root) window.print();
    })();
    return () => {
      cancelled = true;
    };
  }, [request]);

  const requestPrint = useCallback(() => {
    setIsPreparing(true);
    setRequest((n) => n + 1);
  }, []);

  return { rootRef, requestPrint, isPreparing, active: open && request > 0 };
}

export function PrintPortal({
  active,
  rootRef,
  pageRule,
  children,
}: {
  active: boolean;
  rootRef: RefObject<HTMLDivElement | null>;
  /** Body of the @page rule, e.g. "size: A4 portrait; margin: 0". */
  pageRule: string;
  children: ReactNode;
}) {
  if (!active || typeof document === "undefined") return null;
  return createPortal(
    <div id="sk-print-portal-root" ref={rootRef}>
      <style>{`@page { ${pageRule} }`}</style>
      {children}
    </div>,
    document.body,
  );
}
