"use client";

import { Card } from "@/components/ui/card";

interface AdminPlaceholderViewProps {
  title: string;
  description?: string;
}

export function AdminPlaceholderView({
  title,
  description,
}: AdminPlaceholderViewProps) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          {title}
        </h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          {description || `${title} page`}
        </p>
      </div>

      <Card className="border-dashed p-10 text-center dark:border-gray-700 dark:bg-gray-800">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-gray-600 dark:text-gray-400">
          This module has not been built yet. This is a blank template for{" "}
          {title}.
        </p>
      </Card>
    </div>
  );
}
