"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { UserManagement } from "./UserManagement";
import { AdminLayout } from "../AdminLayout";
import { Loader2 } from "lucide-react";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { sectionPermissions } from "@/lib/rbac/navAccess";

function UserManagementFallback() {
  return (
    <div className="flex items-center justify-center h-screen">
      <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
    </div>
  );
}

function UserManagementContent() {
  const searchParams = useSearchParams();
  const section = searchParams.get("section");
  const activeView =
    section === "roles" ? "user_role_permission" : "staff_management";
  // Roles view needs roles:manage; staff view needs users:manage.
  const required =
    section === "roles"
      ? sectionPermissions.user_role_permission
      : sectionPermissions.staff_management;

  return (
    <AdminLayout activeView={activeView} setActiveView={() => {}}>
      <RequirePermission anyOf={required}>
        <UserManagement />
      </RequirePermission>
    </AdminLayout>
  );
}

export default function UserManagementPage() {
  return (
    <Suspense fallback={<UserManagementFallback />}>
      <UserManagementContent />
    </Suspense>
  );
}
