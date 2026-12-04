import { memo } from "react";
import type { LucideIcon } from "lucide-react";

export const ListSkeleton = memo(function ListSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="h-20 bg-gray-100 dark:bg-gray-900 rounded-2xl" />
      ))}
    </div>
  );
});

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  hint?: string;
}

export const EmptyState = memo(function EmptyState({ icon: Icon, title, hint }: EmptyStateProps) {
  return (
    <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
      <div className="flex justify-center mb-3">
        <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-full">
          <Icon className="h-10 w-10 text-gray-300 dark:text-gray-700" />
        </div>
      </div>
      <p className="font-semibold text-gray-900 dark:text-gray-100">{title}</p>
      {hint && <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">{hint}</p>}
    </div>
  );
});
