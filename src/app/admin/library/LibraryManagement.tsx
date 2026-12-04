"use client";

import { useEffect, useState } from "react";
import {
  Book,
  BookX,
  AlertCircle,
  DollarSign,
  Users,
  ArrowRightLeft,
  TrendingUp,
  TrendingDown,
  Plus,
  Loader2,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLibraryStats } from "@/hooks/library/useLibraryStats";
import { BooksManagement } from "@/components/admin/library/BooksManagement";
import { LibraryUsersManagement } from "@/components/admin/library/LibraryUsersManagement";
import { TransactionManagement } from "@/components/admin/library/TransactionManagement";
import { LibrarySettings } from "@/components/admin/library/LibrarySettings";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const LIBRARY_TABS = [
  "overview",
  "books",
  "users",
  "transactions",
  "settings",
  "reports",
] as const;

type LibraryTab = (typeof LIBRARY_TABS)[number];

const isLibraryTab = (value: string | null): value is LibraryTab => {
  if (!value) return false;
  return LIBRARY_TABS.includes(value as LibraryTab);
};

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<any>;
  subtitle?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

function StatCard({
  title,
  value,
  icon: Icon,
  subtitle,
  trend,
  className,
}: StatCardProps) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {subtitle && (
          <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
        )}
        {trend && (
          <div className="flex items-center mt-2">
            {trend.isPositive ? (
              <TrendingUp className="h-4 w-4 text-green-500" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-500" />
            )}
            <span
              className={`text-sm ml-1 ${
                trend.isPositive ? "text-green-600" : "text-red-600"
              }`}
            >
              {trend.value}%
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function LibraryManagement() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTab = isLibraryTab(searchParams.get("tab"))
    ? (searchParams.get("tab") as LibraryTab)
    : "overview";
  const [shouldCreateBook, setShouldCreateBook] = useState(false);
  const { data: stats, isLoading, error } = useLibraryStats({
    enabled: activeTab === "overview",
  });

  const setActiveTab = (tab: LibraryTab) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    if (!isLibraryTab(searchParams.get("tab"))) {
      const params = new URLSearchParams(searchParams.toString());
      params.set("tab", "overview");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }
  }, [pathname, router, searchParams]);

  const handleAddBookClick = () => {
    setActiveTab("books");
    setShouldCreateBook(true);
  };

  if (activeTab === "overview" && isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading library data...</span>
      </div>
    );
  }

  if (activeTab === "overview" && error) {
    return (
      <div className="text-center p-8">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <p className="text-muted-foreground">Failed to load library data</p>
      </div>
    );
  }

  const availabilityPercentage =
    stats && stats.totalBooks > 0
      ? Math.round(
          ((stats.totalBooks - stats.booksIssued) / stats.totalBooks) * 100,
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Library Management
          </h1>
          <p className="text-muted-foreground">
            Manage books, users, transactions, and library operations
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleAddBookClick}>
            <Plus className="h-4 w-4 mr-2" />
            Add Book
          </Button>
          <Button variant="outline" onClick={() => setActiveTab("transactions")}>
            <ArrowRightLeft className="h-4 w-4 mr-2" />
            New Transaction
          </Button>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (isLibraryTab(value)) {
            setActiveTab(value);
          }
        }}
        className="w-full"
      >
        <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b bg-transparent p-0">
          <TabsTrigger
            value="overview"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Overview
          </TabsTrigger>
          <TabsTrigger
            value="books"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Books
          </TabsTrigger>
          <TabsTrigger
            value="users"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Users
          </TabsTrigger>
          <TabsTrigger
            value="transactions"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Transactions
          </TabsTrigger>
          <TabsTrigger
            value="settings"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Settings
          </TabsTrigger>
          <TabsTrigger
            value="reports"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
          >
            Reports
          </TabsTrigger>
        </TabsList>

        {activeTab === "overview" && (
          <TabsContent value="overview" className="mt-4 space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <StatCard
              title="Total Books"
              value={stats?.totalBooks?.toLocaleString() || "0"}
              icon={Book}
              subtitle="In collection"
              trend={{ value: 12, isPositive: true }}
            />

            <StatCard
              title="Books Issued"
              value={stats?.booksIssued || 0}
              icon={BookX}
              subtitle="Currently borrowed"
            />

            <StatCard
              title="Overdue Books"
              value={stats?.overdueBooks || 0}
              icon={AlertCircle}
              subtitle="Needs attention"
              trend={{ value: 8, isPositive: false }}
            />

            <StatCard
              title="Total Fines"
              value={`NPR ${(stats?.totalFines || 0).toLocaleString()}`}
              icon={DollarSign}
              subtitle="Unpaid amount"
            />

            <StatCard
              title="Active Users"
              value={stats?.activeUsers || 0}
              icon={Users}
              subtitle="Registered members"
              trend={{ value: 5, isPositive: true }}
            />

            <StatCard
              title="Today's Transactions"
              value={stats?.todayTransactions || 0}
              icon={ArrowRightLeft}
              subtitle="Issues & Returns"
            />
            </div>

            <div className="grid gap-4 md:grid-cols-7">
              <Card className="md:col-span-4">
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>
                    Latest library transactions and activities
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-muted-foreground">
                    No recent activities to display
                  </div>
                </CardContent>
              </Card>

              <Card className="md:col-span-3">
                <CardHeader>
                  <CardTitle>Book Availability</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>Available</span>
                      <span>{availabilityPercentage}%</span>
                    </div>
                    <Progress value={availabilityPercentage} className="w-full" />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-blue-500 rounded-full mr-2" />
                        <span className="text-sm">Available</span>
                      </div>
                      <Badge variant="secondary">
                        {(stats?.totalBooks || 0) - (stats?.booksIssued || 0)}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-purple-500 rounded-full mr-2" />
                        <span className="text-sm">Issued</span>
                      </div>
                      <Badge variant="secondary">{stats?.booksIssued || 0}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        )}

        {activeTab === "books" && (
          <TabsContent value="books" className="mt-4">
            <BooksManagement
              shouldCreateBook={shouldCreateBook}
              onBookCreated={() => setShouldCreateBook(false)}
            />
          </TabsContent>
        )}

        {activeTab === "users" && (
          <TabsContent value="users" className="mt-4">
            <LibraryUsersManagement />
          </TabsContent>
        )}

        {activeTab === "transactions" && (
          <TabsContent value="transactions" className="mt-4">
            <TransactionManagement />
          </TabsContent>
        )}

        {activeTab === "settings" && (
          <TabsContent value="settings" className="mt-4">
            <LibrarySettings />
          </TabsContent>
        )}

        {activeTab === "reports" && (
          <TabsContent value="reports" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Reports & Analytics</CardTitle>
                <CardDescription>
                  Generate reports and view analytics
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    Reports and analytics coming soon
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
