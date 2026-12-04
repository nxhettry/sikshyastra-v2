"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { usePushNotifications, useSyncPushSubscription } from "@/hooks/usePushNotifications";
import { hasSeenPrompt, isReminderSnoozed, markPromptSeen, snoozeReminder } from "@/lib/push/prompt-storage";
import { InstallSteps, OptInIcon, optInCopy, resolveOptInVariant } from "./PushOptInContent";

type Surface = "sheet" | "banner" | null;

// Users forced to change their password must finish that first.
const PASSWORD_CHANGE_PATH = "/settings/change-password";

// First launch per user gets a full sheet; after that, a dismissible reminder
// on the home screen (snoozed 7 days per dismissal) until push is on.
export function NotificationOptIn() {
  const { user } = useAuth();
  const pathname = usePathname();
  const { status, isReady, available, isWorking, enable } = usePushNotifications();
  const [surface, setSurface] = useState<Surface>(null);

  const userId = user?.id;
  useSyncPushSubscription(userId, status?.subscribed);

  const needsAction = Boolean(
    status && !status.subscribed && (status.needsInstall || (status.supported && available))
  );
  const variant = status ? resolveOptInVariant(status) : "enable";
  const copy = optInCopy(variant);

  useEffect(() => {
    if (!isReady || !userId || !needsAction || pathname.startsWith(PASSWORD_CHANGE_PATH)) {
      setSurface(null);
      return;
    }
    if (!hasSeenPrompt(userId)) setSurface("sheet");
    else if (pathname === "/" && !isReminderSnoozed(userId)) setSurface("banner");
    else setSurface(null);
  }, [isReady, userId, needsAction, pathname]);

  const closeSheet = useCallback(() => {
    if (userId) markPromptSeen(userId);
    setSurface(null);
  }, [userId]);

  const dismissBanner = useCallback(() => {
    if (userId) snoozeReminder(userId);
    setSurface(null);
  }, [userId]);

  const handleEnable = useCallback(async () => {
    try {
      const enabled = await enable();
      if (enabled) toast.success("Notifications turned on");
      else toast.error("Notifications were not allowed");
    } catch {
      toast.error("Couldn't turn on notifications. Please try again.");
    } finally {
      if (userId) markPromptSeen(userId);
    }
  }, [enable, userId]);

  const actions = useMemo(
    () =>
      variant === "enable" ? (
        <Button onClick={handleEnable} disabled={isWorking} className="rounded-xl">
          {isWorking ? "Turning on…" : "Turn on"}
        </Button>
      ) : null,
    [variant, handleEnable, isWorking]
  );

  if (surface === "sheet") {
    return (
      <Sheet open onOpenChange={(open) => !open && closeSheet()}>
        <SheetContent side="bottom" className="rounded-t-3xl px-6 pb-8">
          <SheetHeader className="items-start text-left space-y-3 px-0">
            <OptInIcon variant={variant} />
            <SheetTitle>{copy.title}</SheetTitle>
            <SheetDescription>{copy.body}</SheetDescription>
          </SheetHeader>
          {variant === "install" && <InstallSteps />}
          <div className="mt-6 grid gap-2">
            {actions}
            <Button variant="ghost" onClick={closeSheet} className="rounded-xl">
              {variant === "enable" ? "Not now" : "Got it"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  if (surface === "banner") {
    return (
      <div className="fixed inset-x-0 bottom-28 z-40 px-4 pointer-events-none">
        <div className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-amber-200 dark:border-amber-900 bg-white dark:bg-gray-900 p-3 shadow-lg">
          <OptInIcon variant={variant} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{copy.title}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{copy.body}</p>
            {actions && <div className="mt-2">{actions}</div>}
          </div>
          <button
            type="button"
            aria-label="Remind me later"
            onClick={dismissBanner}
            className="h-8 w-8 shrink-0 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return null;
}
