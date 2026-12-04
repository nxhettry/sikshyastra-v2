"use client";

import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { AdminLayout } from "../AdminLayout";
import { TransportManagement } from "./TransportManagement";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { sectionPermissions } from "@/lib/rbac/navAccess";

function TransportFallback() {
  return (
    <div className="flex items-center justify-center h-screen">
      <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
    </div>
  );
}

export default function TransportPage() {
  return (
    <AdminLayout activeView="transportation" defaultCollapsed>
      <RequirePermission anyOf={sectionPermissions.transportation}>
        <Suspense fallback={<TransportFallback />}>
          <TransportManagement />
        </Suspense>
      </RequirePermission>
    </AdminLayout>
  );
}
