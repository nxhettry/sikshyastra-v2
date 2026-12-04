"use client";

import { memo, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

interface PwaPageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export const PwaPageHeader = memo(function PwaPageHeader({ title, subtitle, action }: PwaPageHeaderProps) {
  const router = useRouter();

  return (
    <header className="px-6 pt-12 pb-6 flex items-center gap-3">
      <button
        type="button"
        aria-label="Go back"
        onClick={router.back}
        className="h-10 w-10 shrink-0 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center"
      >
        <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
      </button>
      <div className="flex-1 min-w-0">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 truncate">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
});
