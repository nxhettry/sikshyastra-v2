"use client";

import { ChevronRight, Home } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { menuItems, type AdminView } from "./navConfig";

interface AdminBreadcrumbsProps {
  activeView: AdminView;
}

export function AdminBreadcrumbs({ activeView }: AdminBreadcrumbsProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeItem = menuItems.find((item) => item.id === activeView);
  if (!activeItem) return null;

  const isChildActive = (href: string) => {
    if (!pathname) return false;
    const [pathOnly, queryOnly] = href.split("?");
    const pathMatches = pathname === pathOnly || pathname.startsWith(`${pathOnly}/`);
    if (!pathMatches) return false;
    if (!queryOnly) return true;
    const hrefParams = new URLSearchParams(queryOnly);
    for (const [key, value] of hrefParams) {
      if (searchParams.get(key) !== value) return false;
    }
    return true;
  };

  const activeChild = activeItem.children?.find((child) => isChildActive(child.href));

  return (
    <nav className="flex items-center gap-1.5 px-4 py-3 text-sm text-gray-500 md:px-6 lg:px-8 dark:text-gray-400" aria-label="Breadcrumb">
      <Link href="/admin" className="flex items-center gap-1 hover:text-gray-700 dark:hover:text-gray-200">
        <Home className="h-3.5 w-3.5" />
        Home
      </Link>
      <ChevronRight className="h-3.5 w-3.5" />
      <span className={activeChild ? "" : "font-medium text-gray-900 dark:text-white"}>
        {activeItem.label}
      </span>
      {activeChild && (
        <>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-gray-900 dark:text-white">{activeChild.label}</span>
        </>
      )}
    </nav>
  );
}
