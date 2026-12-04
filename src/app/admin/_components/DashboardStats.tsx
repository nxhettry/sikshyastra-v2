import { Users, GraduationCap, BookOpen, CheckCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useDashboardStats } from "@/hooks/useDashboardStats";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  description?: string;
  isLoading?: boolean;
}

function StatCard({ title, value, icon: Icon, description, isLoading }: StatCardProps) {
  return (
    <Card className="p-4 md:p-6 hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
            {title}
          </p>
          {isLoading ? (
            <div className="h-8 w-16 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
          ) : (
            <h3 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              {value}
            </h3>
          )}
          {description && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {description}
            </p>
          )}
        </div>
        <div className="p-3 bg-blue-50 dark:bg-blue-900/50 rounded-lg">
          <Icon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
        </div>
      </div>
    </Card>
  );
}

export function DashboardStats() {
  const { data, isLoading } = useDashboardStats();

  const stats = [
    {
      title: "Total Students",
      value: data?.totalStudents ?? 0,
      icon: GraduationCap,
      description: "All students",
    },
    {
      title: "Active Students",
      value: (data as unknown as { activeStudents?: number })?.activeStudents ?? 0,
      icon: GraduationCap,
      description: "Active enrollments",
    },
    {
      title: "Total Staff",
      value: data?.totalStaff ?? 0,
      icon: Users,
      description: "Active accounts",
    },
    {
      title: "Logbook Entries",
      value: data?.logbookEntriesThisMonth ?? 0,
      icon: BookOpen,
      description: "This month",
    },
    {
      title: "Attendance Rate",
      value: `${data?.attendanceRateToday ?? 0}%`,
      icon: CheckCircle,
      description: "Staff, today",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6">
      {stats.map((stat) => (
        <StatCard key={stat.title} {...stat} isLoading={isLoading} />
      ))}
    </div>
  );
}
