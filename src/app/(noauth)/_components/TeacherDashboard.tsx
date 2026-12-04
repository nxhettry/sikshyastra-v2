"use client";

import { useState, useMemo } from "react";
import {
  Bell,
  Clock,
  Users,
  ShieldCheck,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LogbookDrawer, PeriodData } from "@/components/LogbookDrawer";
import { BottomNav } from "./BottomNav";
import { TeacherQuickActions } from "./TeacherQuickActions";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import {
  useTodaySchedule,
  type ExtendedPeriod,
} from "@/hooks/useTodaySchedule";
import { clearMobileViewOverride } from "@/lib/mobileView";

export function TeacherDashboard() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<
    undefined | PeriodData | null
  >(null);
  const router = useRouter();

  const { user } = useAuth();
  const { todaySchedule, nextClass, scheduleLoading, refetchLogbooks } =
    useTodaySchedule();

  const userInitials = useMemo(() => {
    if (!user?.fullname) return "U";
    return user.fullname
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }, [user]);

  const formatTime = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minute.toString().padStart(2, "0")} ${period}`;
  };

  if (scheduleLoading) {
    return (
      <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 flex items-center justify-center overflow-hidden">
        <div className="relative">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-40 w-40 rounded-full bg-amber-200/30 dark:bg-amber-500/20 blur-3xl animate-pulse"></div>
          </div>
          <div className="relative flex flex-col items-center gap-8">
            <div className="relative">
              <svg
                className="w-32 h-32"
                viewBox="0 0 100 100"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect
                  x="20"
                  y="25"
                  width="60"
                  height="50"
                  rx="3"
                  className="fill-gray-200 dark:fill-gray-800"
                />
                <rect
                  x="30"
                  y="35"
                  width="15"
                  height="2"
                  rx="1"
                  className="fill-amber-600 dark:fill-amber-500 animate-pulse [animation-delay:-0.3s]"
                />
                <rect
                  x="30"
                  y="42"
                  width="20"
                  height="2"
                  rx="1"
                  className="fill-amber-600 dark:fill-amber-500 animate-pulse [animation-delay:-0.2s]"
                />
                <rect
                  x="30"
                  y="49"
                  width="18"
                  height="2"
                  rx="1"
                  className="fill-amber-600 dark:fill-amber-500 animate-pulse [animation-delay:-0.1s]"
                />
                <rect
                  x="30"
                  y="56"
                  width="25"
                  height="2"
                  rx="1"
                  className="fill-amber-600 dark:fill-amber-500 animate-pulse"
                />
                <rect
                  x="30"
                  y="63"
                  width="22"
                  height="2"
                  rx="1"
                  className="fill-amber-600 dark:fill-amber-500 animate-pulse [animation-delay:0.1s]"
                />
                <path
                  d="M 50 20 L 45 30 L 55 30 Z"
                  className="fill-amber-600 dark:fill-amber-500 animate-bounce"
                />
                <circle
                  cx="70"
                  cy="45"
                  r="8"
                  className="fill-amber-500 dark:fill-amber-400 animate-pulse [animation-delay:-0.15s]"
                />
                <path
                  d="M 66 47 L 68 49 L 74 43"
                  className="stroke-white dark:stroke-gray-900 stroke-2 fill-none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="flex gap-2">
                <div className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-500 animate-bounce [animation-delay:-0.3s]"></div>
                <div className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-500 animate-bounce [animation-delay:-0.15s]"></div>
                <div className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-500 animate-bounce"></div>
              </div>
              <p className="text-base font-semibold text-gray-700 dark:text-gray-300 animate-pulse">
                Preparing your dashboard...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 font-sans pb-24">
      <header className="px-6 pt-12 pb-6 flex justify-between items-center">
        <div className="flex items-center gap-3 bg-white dark:bg-gray-900 pl-2 pr-4 py-2 rounded-full border dark:border-gray-800 shadow-sm">
          <Avatar className="h-8 w-8">
            <AvatarImage src="https://github.com/shadcn.png" alt="@teacher" />
            <AvatarFallback>{userInitials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-bold text-gray-900 dark:text-gray-100 leading-none">
              {user?.fullname || "User"}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {user?.role || "Teacher"}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          {(user?.role === "principal" ||
            user?.role === "viceprincipal" ||
            user?.role === "coordinator") && (
            <Button
              size="icon"
              variant="outline"
              onClick={() => {
                clearMobileViewOverride();
                router.push("/admin");
              }}
              className="h-12 w-12 rounded-xl border-amber-400 dark:border-amber-500 bg-linear-to-br from-amber-50 to-yellow-50 dark:from-amber-950 dark:to-yellow-950 hover:from-amber-100 hover:to-yellow-100 dark:hover:from-amber-900 dark:hover:to-yellow-900 shadow-lg shadow-amber-200/50 dark:shadow-amber-900/50 hover:shadow-xl hover:shadow-amber-300/60 dark:hover:shadow-amber-800/60 transition-all duration-300"
            >
              <ShieldCheck className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </Button>
          )}
          <Button
            size="icon"
            variant="outline"
            onClick={() => router.push("/notification")}
            className="h-12 w-12 rounded-xl border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <Bell className="h-5 w-5 text-gray-700 dark:text-gray-300" />
          </Button>
        </div>
      </header>

      <main className="px-6 space-y-6">
        {nextClass ? (
          <Card className="rounded-4 bg-black dark:bg-gray-900 text-white border-0 shadow-xl overflow-hidden relative">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-gray-800 dark:bg-gray-700 rounded-full blur-2xl opacity-50"></div>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <Badge className="bg-white/20 hover:bg-white/30 text-white border-0 px-3 py-1">
                  Next Class
                </Badge>
                <Clock className="text-gray-400 h-5 w-5" />
              </div>
              <CardTitle className="text-3xl font-medium mt-2">
                {nextClass.subjectId.name || "Subject"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-gray-300">
                  <Users className="h-4 w-4" />
                  <span className="text-sm">
                    {nextClass.classId.name || "Class"}{" "}
                    {nextClass.classId.grade || ""}
                  </span>
                </div>
                <div className="pt-4 border-t border-white/10 flex justify-between items-end">
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Room
                    </p>
                    <p className="text-xl font-bold">
                      {nextClass.roomNumber || "N/A"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Time
                    </p>
                    <p className="text-xl font-bold">
                      {formatTime(nextClass.startTime)}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="rounded-4 bg-gray-100 dark:bg-gray-900 border-0 shadow-xl overflow-hidden relative">
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <Clock className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p className="text-gray-600 dark:text-gray-400 font-medium">
                  No upcoming classes today
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 px-1">
            Quick Actions
          </h3>
          <TeacherQuickActions role={user?.role} />
        </div>

        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 px-1">
            Today{"'"}s Schedule
          </h3>
          {todaySchedule && todaySchedule.length > 0 ? (
            <div className="space-y-3">
              {todaySchedule.map((period: ExtendedPeriod, index: number) => {
                const now = new Date();
                const currentTime = now.getHours() * 60 + now.getMinutes();
                const [startHour, startMin] = period.startTime
                  .split(":")
                  .map(Number);
                const [endHour, endMin] = period.endTime.split(":").map(Number);
                const periodStartTime = startHour * 60 + startMin;
                const periodEndTime = endHour * 60 + endMin;
                const isPast = periodEndTime < currentTime;
                const isCurrent =
                  periodStartTime <= currentTime && periodEndTime > currentTime;

                if (period.isBreak) {
                  return (
                    <div
                      key={index}
                      className={`flex items-center p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 ${isPast ? "opacity-60" : ""}`}
                    >
                      <div className="w-12 text-center">
                        <span className="block font-bold text-gray-900 dark:text-gray-100">
                          {startHour.toString().padStart(2, "0")}:
                          {startMin.toString().padStart(2, "0")}
                        </span>
                      </div>
                      <div className="w-px h-8 bg-gray-200 dark:bg-gray-700 mx-4"></div>
                      <div>
                        <h4 className="font-bold text-gray-900 dark:text-gray-100">
                          {period.breakType === "lunch"
                            ? "Lunch Break"
                            : "Break"}
                        </h4>
                      </div>
                    </div>
                  );
                }

                const hasLogEntry = period.hasLogEntry;
                return (
                  <button
                    key={index}
                    onClick={() => {
                      if (hasLogEntry) return;
                      setSelectedPeriod(period);
                      setIsDrawerOpen(true);
                    }}
                    disabled={hasLogEntry}
                    className={`w-full flex items-center p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 transition-all ${
                      hasLogEntry
                        ? "opacity-50 cursor-not-allowed"
                        : isPast
                          ? "opacity-60"
                          : isCurrent
                            ? "shadow-md border-blue-300 dark:border-blue-600 ring-2 ring-blue-100 dark:ring-blue-900"
                            : "shadow-sm hover:shadow-md hover:border-gray-300 dark:hover:border-gray-600 active:scale-[0.98]"
                    }`}
                  >
                    <div className="w-12 text-center">
                      <span className="block font-bold text-gray-900 dark:text-gray-100">
                        {startHour.toString().padStart(2, "0")}:
                        {startMin.toString().padStart(2, "0")}
                      </span>
                    </div>
                    <div className="w-px h-8 bg-gray-200 dark:bg-gray-700 mx-4"></div>
                    <div className="text-left flex-1">
                      <h4
                        className={`font-bold text-gray-900 dark:text-gray-100 ${isPast || hasLogEntry ? "decoration-slate-500 dark:decoration-slate-400 line-through decoration-2" : ""}`}
                      >
                        {period.subjectId.name || "Subject"}
                      </h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {period.classId.name || "Class"} • Room{" "}
                        {period.roomNumber || "N/A"}
                      </p>
                    </div>
                    {hasLogEntry && (
                      <Badge className="bg-green-600 text-white text-xs">
                        Logged
                      </Badge>
                    )}
                    {!hasLogEntry && isCurrent && (
                      <Badge className="bg-blue-600 text-white text-xs">
                        Now
                      </Badge>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
              <p className="text-gray-500 dark:text-gray-400">
                No classes scheduled for today
              </p>
            </div>
          )}
        </div>
      </main>

      <BottomNav userRole={user?.role} />

      <LogbookDrawer
        open={isDrawerOpen}
        onOpenChange={(open) => {
          setIsDrawerOpen(open);
          if (!open) refetchLogbooks();
        }}
        periodData={selectedPeriod || undefined}
      />
    </div>
  );
}
