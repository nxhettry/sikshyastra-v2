import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useDashboardStats } from "@/hooks/useDashboardStats";

function RecentUsersSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="h-16 rounded-lg bg-gray-100 dark:bg-gray-700 animate-pulse" />
      ))}
    </div>
  );
}

export function RecentUsers() {
  const { data, isLoading } = useDashboardStats();
  const recentUsers = data?.recentUsers ?? [];

  return (
    <Card className="p-4 md:p-6 dark:bg-gray-800 dark:border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Recent Users
        </h3>
        <Link href="/admin/user">
          <Button variant="ghost" size="sm">
            View All
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <RecentUsersSkeleton />
      ) : recentUsers.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 py-6 text-center">
          No staff accounts yet.
        </p>
      ) : (
        <div className="space-y-3">
          {recentUsers.map((user) => (
            <div
              key={user.id}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300">
                  {user.fullname
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {user.fullname}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {user.email || "—"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Badge
                  variant={user.isActive ? "default" : "secondary"}
                  className={
                    user.isActive
                      ? "bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300"
                      : ""
                  }
                >
                  {user.role}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
