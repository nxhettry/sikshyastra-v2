"use client";

import { useState } from "react";
import { AdminLayout } from "../../AdminLayout";
import { ArrowRightLeft, BookOpenCheck, BookMinus, Search, Filter } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

export default function TransactionsPage() {
  const [activeView] = useState<"library_management">("library_management");

  return (
    <AdminLayout activeView={activeView} defaultCollapsed>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Transaction Management</h1>
            <p className="text-muted-foreground">
              Handle book lending, returns, and transaction history
            </p>
          </div>
          <div className="flex gap-2">
            <Button>
              <BookOpenCheck className="h-4 w-4 mr-2" />
              Issue Book
            </Button>
            <Button variant="outline">
              <BookMinus className="h-4 w-4 mr-2" />
              Return Book
            </Button>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
            <Input 
              placeholder="Search by user name, book title, or barcode..." 
              className="pl-9"
            />
          </div>
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" />
            Filters
          </Button>
        </div>

        <Tabs defaultValue="active" className="space-y-4">
          <TabsList>
            <TabsTrigger value="active">Active Loans</TabsTrigger>
            <TabsTrigger value="overdue">Overdue</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="fines">Fines</TabsTrigger>
          </TabsList>

          <TabsContent value="active">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ArrowRightLeft className="h-5 w-5" />
                  Active Loans
                </CardTitle>
                <CardDescription>
                  Books currently issued to users
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <ArrowRightLeft className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No active loans</h3>
                  <p className="text-muted-foreground mb-4">
                    No books are currently issued to users
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="overdue">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="text-red-600">Overdue Books</span>
                  <Badge variant="destructive">0</Badge>
                </CardTitle>
                <CardDescription>
                  Books that are past their due date
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <BookMinus className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No overdue books</h3>
                  <p className="text-muted-foreground">
                    All books are returned on time
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Transaction History</CardTitle>
                <CardDescription>
                  Complete history of book issues and returns
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <ArrowRightLeft className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No transactions yet</h3>
                  <p className="text-muted-foreground">
                    Transaction history will appear here once books are issued
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="fines">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  Fine Management
                  <Badge variant="outline">NPR 0</Badge>
                </CardTitle>
                <CardDescription>
                  Track and manage overdue fines
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <div className="text-green-600 mb-4">
                    <svg className="h-16 w-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No pending fines</h3>
                  <p className="text-muted-foregreen">
                    All fines have been paid or there are no overdue books
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
