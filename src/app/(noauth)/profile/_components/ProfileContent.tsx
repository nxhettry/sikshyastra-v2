"use client";

import { ArrowLeft } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { Suspense } from "react";
import { ProfileInfo } from "./ProfileInfo";
import { ProfileInfoSkeleton, ProfileHeaderSkeleton } from "./ProfileSkeleton";
import { AccountSettings } from "./AccountSettings";
import { StudentProfilePhoto } from "./StudentProfilePhoto";

export function ProfileContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 font-sans pb-24">
        <ProfileHeaderSkeleton />
        <main className="px-6 space-y-4">
          <ProfileInfoSkeleton />
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400">Please log in to view your profile.</p>
        </div>
      </div>
    );
  }

  const roleDisplay = user.role.charAt(0).toUpperCase() + user.role.slice(1);
  const initials = user.fullname
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <>
      <header className="px-6 pt-12 pb-6">
        <div className="flex items-center justify-between mb-6">
          <Link href="/">
            <Button
              size="icon"
              variant="outline"
              className="h-12 w-12 rounded-xl border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Account</h1>
          <div className="w-12" />
        </div>

        <div className="flex flex-col items-center">
          {user.role === "student" ? (
            <StudentProfilePhoto schoolSlug={user.schoolSlug} />
          ) : (
            <div className="relative">
              <Avatar className="h-24 w-24 border-4 border-white dark:border-gray-900 shadow-lg">
                <AvatarFallback className="text-2xl bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="absolute bottom-0 right-0 h-6 w-6 bg-green-500 rounded-full border-4 border-white dark:border-gray-950"></div>
            </div>
          )}
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-4">{user.fullname}</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">@{user.username}</p>
          <Badge className="mt-3 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 border-0">
            {roleDisplay}
          </Badge>
        </div>
      </header>

      <main className="px-6 space-y-4">
        <Suspense fallback={<ProfileInfoSkeleton />}>
          <ProfileInfo />
        </Suspense>

        <AccountSettings />
      </main>
    </>
  );
}
