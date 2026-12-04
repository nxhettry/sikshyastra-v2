"use client";

import { DashboardStats } from "./DashboardStats";
import { RecentLogbooks } from "./RecentLogbooks";
import { RecentUsers } from "./RecentUsers";

export function DashboardHomeView() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Dashboard
        </h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          High-level overview of current school operations
        </p>
      </div>

      <DashboardStats />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RecentUsers />
        <RecentLogbooks />
      </div>
    </div>
  );
}
