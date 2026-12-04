"use client";

import { User, Briefcase } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { ProfileInfoSkeleton } from "./ProfileSkeleton";

export function ProfileInfo() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <ProfileInfoSkeleton />;
  }

  if (!user) {
    return (
      <Card className="rounded-2xl border-gray-200 dark:border-gray-800 shadow-sm dark:bg-gray-900">
        <CardContent className="p-6 text-center">
          <p className="text-gray-600 dark:text-gray-400">Please log in to view your profile.</p>
        </CardContent>
      </Card>
    );
  }

  const roleDisplay = user.role.charAt(0).toUpperCase() + user.role.slice(1);

  return (
    <Card className="rounded-2xl border-gray-200 dark:border-gray-800 shadow-sm dark:bg-gray-900">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center gap-4 pb-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex-shrink-0">
            <User className="h-5 w-5 text-gray-500 dark:text-gray-400" />
          </div>
          <div className="flex-1">
            <p className="text-sm text-gray-500 dark:text-gray-400">Full Name</p>
            <p className="font-semibold text-gray-900 dark:text-gray-100">{user.fullname}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 pb-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex-shrink-0">
            <User className="h-5 w-5 text-gray-500 dark:text-gray-400" />
          </div>
          <div className="flex-1">
            <p className="text-sm text-gray-500 dark:text-gray-400">Username</p>
            <p className="font-semibold text-gray-900 dark:text-gray-100">@{user.username}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 pb-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex-shrink-0">
            <Briefcase className="h-5 w-5 text-gray-500 dark:text-gray-400" />
          </div>
          <div className="flex-1">
            <p className="text-sm text-gray-500 dark:text-gray-400">Role</p>
            <p className="font-semibold text-gray-900 dark:text-gray-100">{roleDisplay}</p>
          </div>
        </div>

        {user.email && (
          <div className="flex items-center gap-4 pb-4">
            <div className="flex-shrink-0">
              <User className="h-5 w-5 text-gray-500 dark:text-gray-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-500 dark:text-gray-400">Email</p>
              <p className="font-semibold text-gray-900 dark:text-gray-100">{user.email}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
