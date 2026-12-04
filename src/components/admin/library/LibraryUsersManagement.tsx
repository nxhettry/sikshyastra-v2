"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarClock,
  CreditCard,
  Loader2,
  Phone,
  Search,
  UserCircle2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type LibraryUserSummary,
  useLibraryUsers,
  useUserLibraryHistory,
} from "@/hooks/library/useUsers";
import { bsSuffix } from "@/lib/bs-format";

function formatDate(value?: string) {
  if (!value) return "-";
  return `${new Date(value).toLocaleDateString()}${bsSuffix(value)}`;
}

function getStatusBadgeClass(status: string) {
  switch (status) {
    case "issued":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "returned":
      return "bg-green-100 text-green-700 border-green-200";
    case "overdue":
      return "bg-red-100 text-red-700 border-red-200";
    case "lost":
      return "bg-amber-100 text-amber-700 border-amber-200";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function LibraryUsersManagement() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<LibraryUserSummary | null>(null);
  const [historyStatus, setHistoryStatus] = useState("all");
  const debouncedSearch = search.trim();

  const { data, isLoading, isFetching } = useLibraryUsers(debouncedSearch, page);
  const historyQuery = useUserLibraryHistory(
    selectedUser?._id || "",
    historyStatus,
    1,
    { enabled: !!selectedUser }
  );

  const totalPages = useMemo(() => {
    if (!data) return 1;
    return Math.max(1, Math.ceil(data.total / data.limit));
  }, [data]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <Card>
        <CardHeader className="space-y-3">
          <div>
            <CardTitle>Library Users</CardTitle>
            <CardDescription>
              Students are treated as library users. Only library-related details are shown here.
            </CardDescription>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by student name, roll number, email, or phone"
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoading ? (
            <div className="flex h-40 items-center justify-center text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading library users...
            </div>
          ) : data?.users.length ? (
            <div className="space-y-3">
              {data.users.map((user) => {
                const className = user.currentClass?.name || "Unassigned";
                const gradeName = user.currentClass?.grade
                  ?.replaceAll("_", " ")
                  .replace(/\b\w/g, (char) => char.toUpperCase()) || "-";
                const batchName = user.currentClass?.batchId?.name || user.academicYear || "-";
                const isSelected = selectedUser?._id === user._id;

                return (
                  <button
                    key={user._id}
                    type="button"
                    onClick={() => setSelectedUser(user)}
                    className={`w-full rounded-lg border p-4 text-left transition-colors ${
                      isSelected ? "border-primary bg-accent/40" : "hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <UserCircle2 className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{user.fullname}</span>
                          {user.rollNumber ? (
                            <Badge variant="secondary">Roll {user.rollNumber}</Badge>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5" />
                            {user.phone || user.email || "No contact"}
                          </span>
                          <span>Grade: {gradeName}</span>
                          <span>Class: {className}</span>
                          <span>Batch: {batchName}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 text-sm">
                        <Badge variant="outline">{user.activeBooks} active</Badge>
                        <Badge variant={user.unpaidFines > 0 ? "destructive" : "secondary"}>
                          Fine NPR {user.unpaidFines}
                        </Badge>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex h-40 items-center justify-center text-muted-foreground">
              No students found for the library view.
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              {data ? `${data.total} users` : "0 users"}
              {isFetching ? " • updating..." : ""}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page >= totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Library Activity</CardTitle>
          <CardDescription>
            Only library-specific history, fines, and contact-safe academic details are visible.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!selectedUser ? (
            <div className="flex h-72 items-center justify-center text-center text-muted-foreground">
              Select a student to see borrowed books, returns, fines, and history.
            </div>
          ) : (
            <>
              <div className="rounded-lg border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2">
                    <h3 className="font-semibold">{selectedUser.fullname}</h3>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p>Phone: {selectedUser.phone || "-"}</p>
                      <p>Email: {selectedUser.email || "-"}</p>
                      <p>Grade: {selectedUser.currentClass?.grade?.replaceAll("_", " ") || "-"}</p>
                      <p>Class: {selectedUser.currentClass?.name || "-"}</p>
                      <p>Batch: {selectedUser.currentClass?.batchId?.name || selectedUser.academicYear || "-"}</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-right text-sm">
                    <div className="inline-flex items-center gap-2 rounded-md bg-muted px-3 py-2">
                      <BookOpen className="h-4 w-4" />
                      {selectedUser.activeBooks} active books
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-md bg-muted px-3 py-2">
                      <CreditCard className="h-4 w-4" />
                      NPR {selectedUser.unpaidFines} unpaid fines
                    </div>
                  </div>
                </div>
              </div>

              <Tabs value={historyStatus} onValueChange={setHistoryStatus} className="w-full">
                <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b bg-transparent p-0">
                  <TabsTrigger value="all" className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white">
                    All
                  </TabsTrigger>
                  <TabsTrigger value="issued" className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white">
                    Issued
                  </TabsTrigger>
                  <TabsTrigger value="returned" className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white">
                    Returned
                  </TabsTrigger>
                  <TabsTrigger value="overdue" className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white">
                    Overdue
                  </TabsTrigger>
                  <TabsTrigger value="lost" className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white">
                    Lost
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {historyQuery.isLoading ? (
                <div className="flex h-40 items-center justify-center text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Loading library history...
                </div>
              ) : historyQuery.data?.transactions.length ? (
                <div className="space-y-3">
                  {historyQuery.data.transactions.map((transaction) => (
                    <div key={transaction._id} className="rounded-lg border p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{transaction.book?.title || "Unknown book"}</span>
                            <Badge className={getStatusBadgeClass(transaction.status)}>
                              {transaction.status}
                            </Badge>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            <p>Author: {transaction.book?.author || "-"}</p>
                            <p>Barcode: {transaction.copyBarcode}</p>
                            <p>Issued: {formatDate(transaction.issueDate)}</p>
                            <p>Due: {formatDate(transaction.dueDate)}</p>
                            <p>Returned: {formatDate(transaction.returnDate)}</p>
                          </div>
                        </div>
                        <div className="space-y-2 text-right text-sm text-muted-foreground">
                          <div className="inline-flex items-center gap-1">
                            <CalendarClock className="h-4 w-4" />
                            Fine NPR {transaction.fineAmount}
                          </div>
                          <p>{transaction.isFinePaid ? "Fine paid" : "Fine unpaid"}</p>
                          <p>Issued by: {transaction.issuedBy?.fullname || "-"}</p>
                          <p>Received by: {transaction.receivedBy?.fullname || "-"}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-40 items-center justify-center text-muted-foreground">
                  No library history found for this student.
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
