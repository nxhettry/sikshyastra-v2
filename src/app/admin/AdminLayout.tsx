"use client";

import { useEffect, useState } from "react";
import { History, Menu, X } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { AdminTopBar } from "./_components/layout/AdminTopBar";
import { AdminSchoolHeader } from "./_components/layout/AdminSchoolHeader";
import { AdminSidebarNav } from "./_components/layout/AdminSidebarNav";
import { AdminBreadcrumbs } from "./_components/layout/AdminBreadcrumbs";
import type { AdminView } from "./_components/layout/navConfig";
import { useAcademicYearContext } from "@/hooks/useAcademicYearContext";

export type { AdminView };

interface AdminLayoutProps {
  activeView: AdminView;
  setActiveView?: (view: AdminView) => void;
  children: React.ReactNode;
  defaultCollapsed?: boolean;
}

export function AdminLayout({
  activeView,
  children,
  defaultCollapsed = false,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] =
    useState(defaultCollapsed);

  useEffect(() => {
    const saved = localStorage.getItem("adminSidebarCollapsed");
    if (saved !== null) setDesktopSidebarCollapsed(saved === "true");
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "adminSidebarCollapsed",
      String(desktopSidebarCollapsed),
    );
  }, [desktopSidebarCollapsed]);

  const isExpanded = !desktopSidebarCollapsed;
  const { selectedYear, currentYear, isViewingCurrent } = useAcademicYearContext();

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
      <AdminTopBar onOpenMobileSidebar={() => setSidebarOpen(true)} />

      {!isViewingCurrent && selectedYear && (
        <div className="flex shrink-0 items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-800 duration-200 animate-in fade-in slide-in-from-top-1 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
          <History className="h-3.5 w-3.5" />
          <span>
            Viewing <strong>{selectedYear.title}</strong> — historical data.
            {currentYear && ` Switch back to ${currentYear.title} to make changes.`}
          </span>
        </div>
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent
            side="left"
            className="flex w-72 flex-col p-0 dark:bg-gray-800"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Admin navigation</SheetTitle>
            </SheetHeader>
            <AdminSchoolHeader collapsed={false} />
            <AdminSidebarNav activeView={activeView} showLabels />
          </SheetContent>
        </Sheet>

        <aside
          className={`hidden shrink-0 flex-col overflow-hidden border-r bg-white transition-all duration-300 dark:border-gray-700 dark:bg-gray-800 md:flex ${
            isExpanded ? "w-64" : "w-20"
          }`}
        >
          <AdminSchoolHeader collapsed={desktopSidebarCollapsed} />

          <AdminSidebarNav activeView={activeView} showLabels={isExpanded} />

          <div className="shrink-0 border-t p-3 dark:border-gray-700">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDesktopSidebarCollapsed(!desktopSidebarCollapsed)}
              className="w-full justify-center gap-2 text-gray-500 dark:text-gray-400"
            >
              {desktopSidebarCollapsed ? (
                <Menu className="h-4 w-4" />
              ) : (
                <>
                  <X className="h-4 w-4" />
                  <span className="text-xs">Collapse</span>
                </>
              )}
            </Button>
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div className="shrink-0 border-b bg-white dark:border-gray-700 dark:bg-gray-800">
            <AdminBreadcrumbs activeView={activeView} />
          </div>
          <main className="min-h-0 min-w-0 flex-1 overflow-auto">
            <div className="p-4 md:p-6 lg:p-8">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
