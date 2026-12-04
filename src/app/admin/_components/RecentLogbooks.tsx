import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, CheckCircle, AlertCircle } from "lucide-react";
import { useDashboardStats } from "@/hooks/useDashboardStats";
import { bsSuffix } from "@/lib/bs-format";

function RecentLogbooksSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="h-24 rounded-lg bg-gray-100 dark:bg-gray-700 animate-pulse" />
      ))}
    </div>
  );
}

export function RecentLogbooks() {
  const { data, isLoading } = useDashboardStats();
  const recentEntries = data?.recentLogbooks ?? [];

  return (
    <Card className="p-4 md:p-6 dark:bg-gray-800 dark:border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Recent Logbook Entries
        </h3>
        <Link href="/admin/user?staffView=logbook">
          <Button variant="ghost" size="sm">
            View All
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <RecentLogbooksSkeleton />
      ) : recentEntries.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 py-6 text-center">
          No logbook entries yet.
        </p>
      ) : (
        <div className="space-y-3">
          {recentEntries.map((entry) => (
            <div
              key={entry.id}
              className="p-3 rounded-lg border dark:border-gray-700 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {entry.teacherName}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {entry.subjectName} • {entry.className}
                  </p>
                </div>
                <Badge
                  variant={entry.isLateEntry ? "secondary" : "default"}
                  className={`shrink-0 ${
                    entry.isLateEntry
                      ? "bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300"
                      : "bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300"
                  }`}
                >
                  {entry.isLateEntry ? (
                    <AlertCircle className="h-3 w-3 mr-1" />
                  ) : (
                    <CheckCircle className="h-3 w-3 mr-1" />
                  )}
                  {entry.isLateEntry ? "Late Entry" : "On Time"}
                </Badge>
              </div>

              <p className="text-sm text-gray-700 dark:text-gray-300 mb-2 truncate">
                {entry.topic}
              </p>

              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>{entry.duration} min</span>
                </div>
                <span>{new Date(entry.sessionDate).toLocaleDateString()}{bsSuffix(entry.sessionDate)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
