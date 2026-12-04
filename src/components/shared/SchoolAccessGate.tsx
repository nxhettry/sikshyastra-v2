"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { MAINTENANCE_EVENT, readSchoolStatus } from "@/lib/maintenance";
import { useIsLandingRoute } from "@/hooks/useIsLandingRoute";

export function SchoolAccessGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const client = useQueryClient();
  const isLanding = useIsLandingRoute();
  const exempt = isLanding || pathname.startsWith("/platform") || ["/login", "/forgot-password", "/reset-password", "/maintenance", "/unauthorized"].includes(pathname);
  const [checkedPath, setCheckedPath] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);
  useEffect(() => {
    if (exempt) return;
    let disposed = false;
    let sequence = 0;
    const clear = () => { void client.cancelQueries(); client.clear(); };
    const maintenance = () => {
      sequence++;
      setCheckedPath(null);
      clear();
      window.location.replace("/maintenance");
    };
    async function check() {
      const current = ++sequence;
      try {
        const status = await readSchoolStatus();
        if (disposed || current !== sequence) return;
        if (status === "maintenance") { maintenance(); return; }
        if (status === "unauthenticated") { setCheckedPath(null); clear(); window.location.replace("/login"); return; }
        setFailed(false);
        setCheckedPath(pathname);
      } catch {
        // A transport failure does not revoke the last verified session. Block
        // interaction, but retain the mounted form and cache for recovery.
        if (!disposed && current === sequence) setFailed(true);
      }
    }
    // Returning from a file picker also fires focus. Recheck in the background
    // so an approved page stays mounted and retains its selection/upload state.
    const resume = () => { if (document.visibilityState === "visible") void check(); };
    const offline = () => { sequence++; setFailed(true); };
    void check();
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void check(); }, 30000);
    window.addEventListener(MAINTENANCE_EVENT, maintenance);
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    window.addEventListener("offline", offline);
    document.addEventListener("visibilitychange", resume);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      window.removeEventListener(MAINTENANCE_EVENT, maintenance);
      window.removeEventListener("focus", resume);
      window.removeEventListener("online", resume);
      window.removeEventListener("offline", offline);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [pathname, exempt, client, retryAttempt]);
  const hasAccess = exempt || checkedPath === pathname;
  const blocked = !exempt && (!hasAccess || failed);
  return <>
    {/* Keep the wrapper stable across failures so React retains upload state.
        Unverified routes and revoked sessions never render protected children. */}
    <div hidden={blocked} inert={blocked} style={{ display: blocked ? "none" : "contents" }}>
      {hasAccess ? children : null}
    </div>
    {blocked && <main className="min-h-[100dvh] flex items-center justify-center p-6 text-center"><div role="status">
    <h1 className="text-xl font-semibold">{failed ? "The system is currently unavailable" : "Checking school access…"}</h1>
    {failed && <><p className="mt-3 text-gray-500">Check your connection and try again.</p><button type="button" className="mt-5 underline" onClick={() => setRetryAttempt((attempt) => attempt + 1)}>Try again</button></>}
  </div></main>}
  </>;
}
