"use client";

import { memo } from "react";
import { BellRing, BellOff, Share, SquarePlus } from "lucide-react";
import type { PushStatus } from "@/hooks/usePushNotifications";

export type OptInVariant = "enable" | "install" | "blocked";

export const resolveOptInVariant = (status: PushStatus): OptInVariant =>
  status.needsInstall ? "install" : status.permission === "denied" ? "blocked" : "enable";

const COPY: Record<OptInVariant, { title: string; body: string }> = {
  enable: {
    title: "Turn on notifications",
    body: "Get notified the moment your school publishes a new notice, even when the app is closed.",
  },
  install: {
    title: "Add the app to get notifications",
    body: "On iPhone and iPad, notifications only work after the app is added to your Home Screen.",
  },
  blocked: {
    title: "Notifications are blocked",
    body: "You'll miss new school notices. Allow notifications for this site in your browser or phone settings, then reopen the app.",
  },
};

export const OptInIcon = memo(function OptInIcon({ variant }: { variant: OptInVariant }) {
  const Icon = variant === "blocked" ? BellOff : BellRing;
  return (
    <div className="h-12 w-12 shrink-0 rounded-2xl bg-amber-50 dark:bg-amber-950 flex items-center justify-center">
      <Icon className="h-6 w-6 text-amber-600 dark:text-amber-400" />
    </div>
  );
});

export const optInCopy = (variant: OptInVariant) => COPY[variant];

export const InstallSteps = memo(function InstallSteps() {
  return (
    <ol className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
      <li className="flex items-center gap-2">
        <span className="font-semibold">1.</span> Tap
        <Share className="h-4 w-4 text-blue-600" /> <span className="font-medium">Share</span> in Safari
      </li>
      <li className="flex items-center gap-2">
        <span className="font-semibold">2.</span> Choose
        <SquarePlus className="h-4 w-4" /> <span className="font-medium">Add to Home Screen</span>
      </li>
      <li className="flex items-center gap-2">
        <span className="font-semibold">3.</span> Open the app from your Home Screen and turn notifications on
      </li>
    </ol>
  );
});
