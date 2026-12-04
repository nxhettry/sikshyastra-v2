"use client";

import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { AdminLayout } from "../AdminLayout";
import { NewAccountingManagement } from "./NewAccountingManagement";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { sectionPermissions } from "@/lib/rbac/navAccess";

function AccountingFallback() {
  return (
    <div className="flex items-center justify-center h-screen">
      <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
    </div>
  );
}

export default function AccountingPage() {
  return (
    <AdminLayout
      activeView="fee_billing_management"
      setActiveView={() => {}}
      defaultCollapsed
    >
      <RequirePermission anyOf={sectionPermissions.fee_billing_management}>
        <Suspense fallback={<AccountingFallback />}>
          <NewAccountingManagement />
        </Suspense>
      </RequirePermission>
    </AdminLayout>
  );
}
