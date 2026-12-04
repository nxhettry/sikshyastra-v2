"use client";

import { useState } from "react";
import { ChevronDown, KeyRound, LogOut, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authApi } from "@/app/(auth)/api";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { hasDualAppAccess } from "@/lib/rbac/config";
import { enableMobileViewOverride } from "@/lib/mobileView";

const formatRole = (role: string) =>
  role
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

export function AdminUserMenu() {
  const router = useRouter();
  const { user } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (!user) return null;

  const canViewMobileApp = hasDualAppAccess(user.role, user.appAccess);

  const handleViewMobileApp = () => {
    enableMobileViewOverride();
    router.push("/");
  };

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await authApi.logout();
      toast.success("Logged out successfully");
      router.replace("/login");
      router.refresh();
    } catch (error) {
      toast.error("Failed to logout");
      console.error(error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <Avatar className="size-8">
            <AvatarFallback className="bg-blue-100 text-sm font-semibold text-blue-700 dark:bg-blue-900 dark:text-blue-300">
              {getInitials(user.fullname)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden text-left sm:block">
            <span className="block text-sm font-semibold leading-tight text-gray-900 dark:text-white">
              {user.fullname}
            </span>
            <span className="block text-xs leading-tight text-gray-500 dark:text-gray-400">
              {formatRole(user.role)}
            </span>
          </span>
          <ChevronDown className="hidden h-4 w-4 text-gray-400 sm:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <span className="block text-sm font-medium text-gray-900 dark:text-white">
            {user.fullname}
          </span>
          <span className="block text-xs font-normal text-gray-500 dark:text-gray-400">
            {formatRole(user.role)}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {canViewMobileApp && (
          <DropdownMenuItem onClick={handleViewMobileApp}>
            <Smartphone className="h-4 w-4" />
            View mobile app
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => router.push("/admin/change-password")}>
          <KeyRound className="h-4 w-4" />
          Change password
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="text-red-600 focus:text-red-600 dark:text-red-400"
        >
          <LogOut className="h-4 w-4" />
          {isLoggingOut ? "Logging out..." : "Logout"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
