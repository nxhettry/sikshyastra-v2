"use client";

import { useAuth } from "@/hooks/useAuth";
import { useAcademicYears } from "@/hooks/useAcademicYears";

interface AdminSchoolHeaderProps {
  collapsed: boolean;
}

export function AdminSchoolHeader({ collapsed }: AdminSchoolHeaderProps) {
  const { user } = useAuth();
  const { data } = useAcademicYears({ status: "all", isDefault: true });
  const activeYear = data?.data?.[0]?.title;

  if (collapsed) return null;
  if (!user) return null;

  return (
    <div className="shrink-0 border-b px-4 py-3 dark:border-gray-700">
      <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
        {user.schoolName}
      </p>
      {activeYear && (
        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
          {activeYear} Academic Year
        </p>
      )}
    </div>
  );
}
