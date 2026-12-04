"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { usePermission } from "@/hooks/usePermission";
import { useFeatures } from "@/hooks/useFeatures";
import { menuItems, groupMenuItemsBySection, type AdminView } from "./navConfig";

interface AdminSidebarNavProps {
  activeView: AdminView;
  showLabels: boolean;
}

export function AdminSidebarNav({
  activeView,
  showLabels,
}: AdminSidebarNavProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { hasAny, isLoading: permissionsLoading } = usePermission();
  const { has: hasFeature, isLoading: featuresLoading } = useFeatures();
  const isLoading = permissionsLoading || featuresLoading;

  // Filter menu items by user permissions AND the school's feature flags.
  // Items with empty permission list are always shown once the feature check passes.
  // Children carrying their own featureKey (e.g. staff submenu items) are
  // filtered too, so a disabled sub-feature doesn't leave a dead link behind.
  const visibleSections = useMemo(() => {
    if (isLoading) return [];
    const visibleItems = menuItems
      .filter(
        (item) =>
          hasFeature(item.featureKey) &&
          (item.permissions.length === 0 || hasAny(item.permissions)),
      )
      .map((item) =>
        item.children
          ? {
              ...item,
              children: item.children.filter(
                (child) => !child.featureKey || hasFeature(child.featureKey),
              ),
            }
          : item,
      );
    return groupMenuItemsBySection(visibleItems);
  }, [hasAny, hasFeature, isLoading]);

  const isChildActive = (href: string) => {
    if (!pathname) return false;
    const [pathOnly, queryOnly] = href.split("?");
    const pathMatches =
      pathname === pathOnly || pathname.startsWith(`${pathOnly}/`);
    if (!pathMatches) return false;
    if (!queryOnly) return true;

    // Sibling children often share a pathname and differ only by query
    // params (e.g. staffView=logbook vs staffView=homework), so the path
    // match alone isn't enough to tell them apart.
    const hrefParams = new URLSearchParams(queryOnly);
    for (const [key, value] of hrefParams) {
      if (searchParams.get(key) !== value) return false;
    }
    return true;
  };

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    menuItems.forEach((item) => {
      if (item.children?.some((child) => isChildActive(child.href))) {
        initial[item.id] = true;
      }
    });
    return initial;
  });

  if (isLoading) {
    return (
      <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      </nav>
    );
  }

  if (visibleSections.length === 0) {
    return (
      <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
        <p className="px-3 py-4 text-sm text-gray-500 dark:text-gray-400">
          You don&apos;t have access to any admin sections. Contact your
          administrator.
        </p>
      </nav>
    );
  }

  return (
    <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
      {visibleSections.map((section) => (
        <div key={section.id} className="space-y-1">
          {showLabels && (
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              {section.label}
            </p>
          )}
          {section.items.map((item) => {
            const hasChildren = !!item.children?.length;
            const childActive =
              hasChildren &&
              item.children!.some((child) => isChildActive(child.href));
            const isActive = activeView === item.id || childActive;
            const isOpen = openMenus[item.id] ?? childActive;

            if (hasChildren) {
              // Collapsed desktop rail has no room for a label + submenu, so it
              // falls back to a plain icon link (same shape as a childless item)
              // instead of a toggle button that would overflow the 80px column.
              if (!showLabels) {
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
                      isActive
                        ? "bg-blue-50 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300"
                        : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                    }`}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                  </Link>
                );
              }

              return (
                <div key={item.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenus((prev) => ({ ...prev, [item.id]: !isOpen }))
                    }
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
                      isActive
                        ? "bg-blue-50 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300"
                        : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                    }`}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    <span className="flex-1 text-left text-sm font-medium">
                      {item.label}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="ml-8 space-y-1 border-l border-gray-200 pl-3 dark:border-gray-700">
                      {item.children!.map((child, childIdx) => {
                        const active = isChildActive(child.href);
                        const previousGroup = item.children![childIdx - 1]?.group;
                        const showGroupLabel = child.group && child.group !== previousGroup;
                        return (
                          <div key={child.href}>
                            {showGroupLabel && (
                              <p
                                className={`mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 ${
                                  childIdx === 0 ? "mt-0" : "mt-3"
                                }`}
                              >
                                {child.group}
                              </p>
                            )}
                            <Link
                              href={child.href}
                              className={`block rounded-md px-3 py-2 text-sm transition-colors ${
                                active
                                  ? "bg-blue-50 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300"
                                  : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                              }`}
                            >
                              {child.label}
                            </Link>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
                  isActive
                    ? "bg-blue-50 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300"
                    : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                }`}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {showLabels && (
                  <span className="flex-1 text-sm font-medium">{item.label}</span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
