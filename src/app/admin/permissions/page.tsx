"use client";

import { ShieldCheck } from "lucide-react";
import { AdminLayout } from "../AdminLayout";
import { RolesPermissionsPanel } from "../user/RolesPermissionsPanel";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { sectionPermissions } from "@/lib/rbac/navAccess";

export default function PermissionsPage() {
  return (
    <AdminLayout activeView="user_role_permission" defaultCollapsed>
      <RequirePermission anyOf={sectionPermissions.user_role_permission}>
        <div className="space-y-6">
          <header className="flex items-start gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
                Roles &amp; Permissions
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Configure what each role can see and do. Pick a role on the left,
                adjust section access on the right, then save. Reset returns a role
                to its built-in defaults.
              </p>
            </div>
          </header>
          <RolesPermissionsPanel />
        </div>
      </RequirePermission>
    </AdminLayout>
  );
}
