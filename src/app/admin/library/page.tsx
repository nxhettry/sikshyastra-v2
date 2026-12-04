"use client";

import { useState } from "react";
import { AdminLayout } from "../AdminLayout";
import { LibraryManagement } from "./LibraryManagement";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { sectionPermissions } from "@/lib/rbac/navAccess";

export default function LibraryPage() {
  const [activeView] = useState<"library_management">("library_management");

  return (
    <AdminLayout activeView={activeView} defaultCollapsed>
      <RequirePermission anyOf={sectionPermissions.library_management}>
        <LibraryManagement />
      </RequirePermission>
    </AdminLayout>
  );
}
