"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Bell, ChevronRight, Info, Lock, LogOut, Moon, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { authApi } from "@/app/(auth)/api";
import { usePushNotifications } from "@/hooks/usePushNotifications";

type SettingItem = {
  icon: LucideIcon;
  label: string;
  description: string;
  color: string;
} & (
  | { type: "toggle"; value: boolean; disabled?: boolean; onChange: (value: boolean) => void }
  | { type: "link"; href: string }
  | { type: "static" }
);

type SettingGroup = { title: string; items: SettingItem[] };

function SettingRow({ item }: { item: SettingItem }) {
  const content = (
    <>
      <div className={`h-10 w-10 rounded-xl ${item.color} flex items-center justify-center shrink-0`}>
        <item.icon className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0 text-left">
        <p className="font-semibold text-gray-900 dark:text-gray-100">{item.label}</p>
        <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{item.description}</p>
      </div>
      {item.type === "toggle" && (
        <Switch
          checked={item.value}
          disabled={item.disabled}
          onCheckedChange={item.onChange}
          className="shrink-0"
        />
      )}
      {item.type === "link" && <ChevronRight className="h-5 w-5 text-gray-400 dark:text-gray-600 shrink-0" />}
    </>
  );

  return item.type === "link" ? (
    <Link
      href={item.href}
      className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors"
    >
      {content}
    </Link>
  ) : (
    <div className="flex items-center gap-4 p-4">{content}</div>
  );
}

export function AccountSettings() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();
  const push = usePushNotifications();
  const { enable: enablePush, disable: disablePush } = push;

  useEffect(() => {
    setMounted(true);
  }, []);

  const handlePushToggle = useCallback(
    async (value: boolean) => {
      try {
        if (!value) {
          await disablePush();
          toast.success("Notifications turned off");
        } else if (await enablePush()) {
          toast.success("Notifications turned on");
        } else {
          toast.error("Notifications were not allowed");
        }
      } catch {
        toast.error("Couldn't update notification settings");
      }
    },
    [enablePush, disablePush]
  );

  const handleThemeToggle = useCallback((value: boolean) => setTheme(value ? "dark" : "light"), [setTheme]);

  const handleLogout = useCallback(async () => {
    try {
      setIsLoggingOut(true);
      await authApi.logout();
      toast.success("Logged out successfully");
      router.push("/login");
    } catch {
      toast.error("Failed to logout");
    } finally {
      setIsLoggingOut(false);
    }
  }, [router]);

  const pushDescription = !push.status
    ? "Checking…"
    : push.status.needsInstall
      ? "Add the app to your Home Screen first"
      : !push.status.supported || !push.available
        ? "Not supported on this device"
        : push.status.permission === "denied"
          ? "Blocked — allow in browser settings"
          : "Alerts for notices and marks entry";
  const pushToggleDisabled = push.isWorking || !push.available || push.status?.permission === "denied";
  const pushSubscribed = Boolean(push.status?.subscribed);

  const groups = useMemo<SettingGroup[]>(
    () => [
      {
        title: "Appearance",
        items: [
          {
            icon: Moon,
            label: "Dark Mode",
            description: "Use dark theme",
            type: "toggle",
            value: mounted ? theme === "dark" : false,
            onChange: handleThemeToggle,
            color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400",
          },
        ],
      },
      {
        title: "Notifications",
        items: [
          {
            icon: Bell,
            label: "Push Notifications",
            description: pushDescription,
            type: "toggle",
            value: pushSubscribed,
            disabled: pushToggleDisabled,
            onChange: handlePushToggle,
            color: "bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400",
          },
        ],
      },
      {
        title: "Security",
        items: [
          {
            icon: Lock,
            label: "Change Password",
            description: "Update your password",
            type: "link",
            href: "/settings/change-password",
            color: "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400",
          },
        ],
      },
      {
        title: "Support",
        items: [
          {
            icon: Info,
            label: "About",
            description: "App version 1.0.0",
            type: "static",
            color: "bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400",
          },
        ],
      },
    ],
    [mounted, theme, handleThemeToggle, pushDescription, pushSubscribed, pushToggleDisabled, handlePushToggle]
  );

  return (
    <>
      {groups.map((group) => (
        <div key={group.title}>
          <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 px-1">
            {group.title}
          </h3>
          <Card className="rounded-2xl border-gray-200 dark:border-gray-800 shadow-sm dark:bg-gray-900">
            <CardContent className="p-0">
              {group.items.map((item, index) => (
                <div key={item.label}>
                  <SettingRow item={item} />
                  {index < group.items.length - 1 && <div className="h-px bg-gray-100 dark:bg-gray-800 mx-4" />}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ))}

      <button
        onClick={handleLogout}
        disabled={isLoggingOut}
        className="w-full flex items-center gap-4 p-4 bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900 rounded-2xl hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors disabled:opacity-50"
      >
        <div className="h-10 w-10 rounded-xl bg-red-100 dark:bg-red-950 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
          <LogOut className="h-5 w-5" />
        </div>
        <div className="flex-1 text-left">
          <p className="font-semibold text-red-600 dark:text-red-400">
            {isLoggingOut ? "Logging out..." : "Log Out"}
          </p>
          <p className="text-sm text-red-500/80">Sign out of your account</p>
        </div>
      </button>

      <p className="text-center text-xs text-gray-400 dark:text-gray-600 py-4">Sikshyastra v1.0.0</p>
    </>
  );
}
