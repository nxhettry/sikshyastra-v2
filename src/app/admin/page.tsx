"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminLayout, type AdminView } from "./AdminLayout";
import { AttendanceView } from "./_components/AttendanceView";
import { NoticesView } from "./_components/NoticesView";
import { ReportsView } from "./_components/ReportsView";
import { SchoolCalendarView } from "./_components/calendar/SchoolCalendarView";
import { AcademicsSectionView } from "./_components/AcademicsSectionView";
import { AdminPlaceholderView } from "./_components/AdminPlaceholderView";
import { ExamResultManagementView } from "./_components/ExamResultManagementView";
import { ClassTestManagementView } from "./_components/class-test/ClassTestManagementView";
import { DashboardHomeView } from "./_components/DashboardHomeView";
import { MisView } from "./_components/MisView";
import { SchoolSettingsView } from "./_components/SchoolSettingsView";
import { Loader2 } from "lucide-react";
import { usePermission } from "@/hooks/usePermission";
import {
  resolveFirstAllowedSection,
  sectionLandingPath,
  sectionPermissions,
  type AdminSectionId,
} from "@/lib/rbac/navAccess";

const legacyViewMap: Record<string, AdminView> = {
  attendance: "attendance_management",
  notices: "notice_announcement",
  calendar: "school_calendar",
  reports: "reports",
  academics: "class_section_subject_management",
  classes: "class_section_subject_management",
  subjects: "class_section_subject_management",
  schedule: "mis",
  logbook: "mis",
  academic_years: "school_settings",
};

const normalizeView = (rawView: string | null): AdminView => {
  if (!rawView) return "dashboard";

  if (rawView in legacyViewMap) {
    return legacyViewMap[rawView];
  }

  const nextView = rawView as AdminView;
  const validViews: AdminView[] = [
    "dashboard",
    "mis",
    "staff_management",
    "class_section_subject_management",
    "attendance_management",
    "fee_billing_management",
    "exam_result_management",
    "class_test_management",
    "school_accounting",
    "library_management",
    "transportation",
    "notice_announcement",
    "school_calendar",
    "id_card_management",
    "reports",
    "user_role_permission",
    "school_settings",
  ];

  return validViews.includes(nextView) ? nextView : "dashboard";
};

function AdminDashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, isLoading, hasAny } = usePermission();
  const view = normalizeView(searchParams.get("view"));

  // Map AdminView (from page) to AdminSectionId (used in nav access map).
  // They're identical strings today, but the cast lets the navAccess module stay decoupled.
  const requiredPermissions =
    sectionPermissions[view as AdminSectionId] ?? sectionPermissions.dashboard;
  const allowed = !isLoading && user && hasAny(requiredPermissions);

  useEffect(() => {
    if (isLoading || !user) return;
    if (allowed) return;
    // User landed on a view they can't see — bounce them to their first allowed section.
    const landingSection = resolveFirstAllowedSection(user.permissions);
    if (
      landingSection &&
      sectionLandingPath[landingSection] !== `/admin?view=${view}`
    ) {
      router.replace(sectionLandingPath[landingSection]);
    } else {
      router.replace("/unauthorized?reason=permission");
    }
  }, [allowed, isLoading, user, view, router]);

  const renderContent = () => {
    switch (view) {
      case "mis":
        return <MisView />;
      case "class_section_subject_management":
        return <AcademicsSectionView />;
      case "attendance_management":
        return <AttendanceView />;
      case "notice_announcement":
        return <NoticesView />;
      case "school_calendar":
        return <SchoolCalendarView />;
      case "reports":
        return <ReportsView />;
      case "exam_result_management":
        return <ExamResultManagementView />;
      case "class_test_management":
        return <ClassTestManagementView />;
      case "school_accounting":
        return <AdminPlaceholderView title="School Accounting" />;
      case "transportation":
        return <AdminPlaceholderView title="Transportation" />;
      case "id_card_management":
        return <AdminPlaceholderView title="ID Card management" />;
      case "school_settings":
        return <SchoolSettingsView />;
      default:
        return <DashboardHomeView />;
    }
  };

  // While auth is loading OR we're about to redirect, render a loader rather than flashing
  // protected content.
  if (isLoading || !user || !allowed) {
    return (
      <AdminLayout activeView={view} setActiveView={() => {}}>
        <div className="flex h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout activeView={view} setActiveView={() => {}}>
      {renderContent()}
    </AdminLayout>
  );
}

function AdminDashboardFallback() {
  return (
    <div className="flex items-center justify-center h-screen">
      <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <Suspense fallback={<AdminDashboardFallback />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
