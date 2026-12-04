"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  Search,
  Calendar,
  User,
  Book,
  DollarSign,
  Loader2,
  ArrowRightLeft,
  Receipt,
  RotateCcw,
} from "lucide-react";
import {
  useTransactions,
  useReturnBook,
  usePayFine,
  type LibraryTransaction,
} from "@/hooks/library/useTransactions";
import { toast } from "sonner";
import { bsSuffix } from "@/lib/bs-format";

function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timeout);
  }, [value, delayMs]);

  return debounced;
}

export function TransactionHistory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedTransaction, setSelectedTransaction] = useState<LibraryTransaction | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const limit = 20;

  const debouncedSearch = useDebouncedValue(searchQuery.trim(), 400);

  const statusParam = statusFilter === "all" ? undefined : statusFilter;
  const { data: transactions = [], isLoading, isFetching, error } = useTransactions(
    {
      status: statusParam,
      search: debouncedSearch || undefined,
      page,
      limit,
    },
    {
      refetchIntervalMs: 30_000,
    },
  );
  const returnBook = useReturnBook();
  const payFine = usePayFine();

  const hasNextPage = transactions.length === limit;

  const stats = useMemo(() => {
    return {
      total: transactions.length,
      issuedOrOverdue: transactions.filter(
        (transaction) => transaction.status === "issued" || transaction.status === "overdue",
      ).length,
      overdue: transactions.filter((transaction) => transaction.status === "overdue").length,
      totalFines: transactions.reduce((sum, transaction) => sum + (transaction.fineAmount || 0), 0),
    };
  }, [transactions]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "issued":
        return "bg-blue-100 text-blue-800";
      case "returned":
        return "bg-green-100 text-green-800";
      case "overdue":
        return "bg-red-100 text-red-800";
      case "lost":
        return "bg-gray-200 text-gray-900";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "student":
        return "bg-purple-100 text-purple-800";
      case "teacher":
        return "bg-orange-100 text-orange-800";
      case "staff":
        return "bg-indigo-100 text-indigo-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getUserName = (transaction: LibraryTransaction) => {
    return typeof transaction.user === "string" ? "Unknown User" : transaction.user?.fullname || "Unknown User";
  };

  const getUserRole = (transaction: LibraryTransaction) => {
    return typeof transaction.user === "string" ? "unknown" : transaction.user?.role || "unknown";
  };

  const getBookTitle = (transaction: LibraryTransaction) => {
    return typeof transaction.book === "string" ? "Unknown Book" : transaction.book?.title || "Unknown Book";
  };

  const getBookAuthor = (transaction: LibraryTransaction) => {
    return typeof transaction.book === "string" ? "-" : transaction.book?.author || "-";
  };

  const getStaffName = (
    staff: LibraryTransaction["issuedBy"] | LibraryTransaction["receivedBy"],
  ) => {
    if (!staff) return "-";
    return typeof staff === "string" ? "-" : staff.fullname || "-";
  };

  const openDetails = (transaction: LibraryTransaction) => {
    setSelectedTransaction(transaction);
    setDetailsOpen(true);
  };

  const handleReturnNow = async () => {
    if (!selectedTransaction) return;

    try {
      await returnBook.mutateAsync({
        transactionId: selectedTransaction._id,
      });
      toast.success("Book returned successfully");
      setDetailsOpen(false);
    } catch (error: any) {
      toast.error(error?.message || "Failed to return book");
    }
  };

  const handlePayFine = async () => {
    if (!selectedTransaction) return;

    try {
      await payFine.mutateAsync({
        transactionId: selectedTransaction._id,
        amount: selectedTransaction.fineAmount,
      });
      toast.success("Fine paid successfully");
      setDetailsOpen(false);
    } catch (error: any) {
      toast.error(error?.message || "Failed to pay fine");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search by user, book, or barcode..."
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setPage(1);
                }}
                className="pl-10"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                className="rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="all">All Status</option>
                <option value="issued">Issued</option>
                <option value="returned">Returned</option>
                <option value="overdue">Overdue</option>
                <option value="lost">Lost</option>
              </select>
              {isFetching && !isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Transactions (Page)</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <div className="rounded-full bg-blue-100 p-3">
                <Book className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Currently Issued</p>
                <p className="text-2xl font-bold">{stats.issuedOrOverdue}</p>
              </div>
              <div className="rounded-full bg-orange-100 p-3">
                <User className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Overdue</p>
                <p className="text-2xl font-bold text-red-600">{stats.overdue}</p>
              </div>
              <div className="rounded-full bg-red-100 p-3">
                <Calendar className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Fines (Page)</p>
                <p className="text-2xl font-bold text-green-600">NPR {stats.totalFines}</p>
              </div>
              <div className="rounded-full bg-green-100 p-3">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Live Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Loading transactions...
            </div>
          ) : error ? (
            <div className="py-8 text-center text-red-600">Failed to load transaction history.</div>
          ) : transactions.length === 0 ? (
            <div className="py-8 text-center text-gray-500">No transactions found.</div>
          ) : (
            <div className="space-y-4">
              {transactions.map((transaction) => (
                <button
                  key={transaction._id}
                  type="button"
                  className="w-full rounded-lg border p-4 text-left transition-shadow hover:shadow-sm"
                  onClick={() => openDetails(transaction)}
                >
                  <div className="grid items-center gap-4 md:grid-cols-12">
                    <div className="space-y-1 md:col-span-5">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{getBookTitle(transaction)}</h3>
                        <Badge className={getStatusColor(transaction.status)} variant="secondary">
                          {transaction.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">by {getBookAuthor(transaction)}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600">{getUserName(transaction)}</span>
                        <Badge className={getRoleColor(getUserRole(transaction))} variant="secondary">
                          {getUserRole(transaction)}
                        </Badge>
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <p className="text-xs text-gray-500">Barcode</p>
                      <p className="font-mono text-sm">{transaction.copyBarcode}</p>
                    </div>

                    <div className="space-y-1 md:col-span-3">
                      <div>
                        <p className="text-xs text-gray-500">Issue Date</p>
                        <p className="text-sm">
                          {new Date(transaction.issueDate).toLocaleDateString()}
                          {bsSuffix(transaction.issueDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Due Date</p>
                        <p
                          className={`text-sm ${
                            transaction.status === "overdue" ? "font-semibold text-red-600" : ""
                          }`}
                        >
                          {new Date(transaction.dueDate).toLocaleDateString()}
                          {bsSuffix(transaction.dueDate)}
                        </p>
                      </div>
                      {transaction.returnDate && (
                        <div>
                          <p className="text-xs text-gray-500">Return Date</p>
                          <p className="text-sm">
                            {new Date(transaction.returnDate).toLocaleDateString()}
                            {bsSuffix(transaction.returnDate)}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="text-right md:col-span-2">
                      <p className="text-xs text-gray-500">Fine</p>
                      <p
                        className={`text-sm font-semibold ${
                          transaction.fineAmount > 0 ? "text-red-600" : "text-green-600"
                        }`}
                      >
                        NPR {transaction.fineAmount}
                      </p>
                      {transaction.fineAmount > 0 && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {transaction.isFinePaid ? "Paid" : "Unpaid"}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              ))}

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
                  disabled={page === 1 || isFetching}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">Page {page}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((currentPage) => currentPage + 1)}
                  disabled={!hasNextPage || isFetching}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              Full transaction information with contextual actions.
            </DialogDescription>
          </DialogHeader>

          {selectedTransaction ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold">{getBookTitle(selectedTransaction)}</h3>
                  <p className="text-sm text-muted-foreground">by {getBookAuthor(selectedTransaction)}</p>
                </div>
                <Badge className={getStatusColor(selectedTransaction.status)} variant="secondary">
                  {selectedTransaction.status}
                </Badge>
              </div>

              <Separator />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">User</p>
                  <p className="font-medium">{getUserName(selectedTransaction)}</p>
                  <p className="text-sm text-muted-foreground">Role: {getUserRole(selectedTransaction)}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Copy Barcode</p>
                  <p className="font-mono font-medium">{selectedTransaction.copyBarcode}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Issue Date</p>
                  <p>
                    {new Date(selectedTransaction.issueDate).toLocaleString()}
                    {bsSuffix(selectedTransaction.issueDate)}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Due Date</p>
                  <p>
                    {new Date(selectedTransaction.dueDate).toLocaleString()}
                    {bsSuffix(selectedTransaction.dueDate)}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Return Date</p>
                  <p>
                    {selectedTransaction.returnDate
                      ? `${new Date(selectedTransaction.returnDate).toLocaleString()}${bsSuffix(selectedTransaction.returnDate)}`
                      : "-"}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Fine</p>
                  <p className="font-medium">NPR {selectedTransaction.fineAmount}</p>
                  {selectedTransaction.fineAmount > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {selectedTransaction.isFinePaid
                        ? `Paid${selectedTransaction.finePaidDate ? ` on ${new Date(selectedTransaction.finePaidDate).toLocaleDateString()}${bsSuffix(selectedTransaction.finePaidDate)}` : ""}`
                        : "Unpaid"}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Issued By</p>
                  <p>{getStaffName(selectedTransaction.issuedBy)}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Received By</p>
                  <p>{getStaffName(selectedTransaction.receivedBy)}</p>
                </div>
              </div>

              {selectedTransaction.remarks && (
                <div className="rounded-md border p-3">
                  <p className="text-sm text-muted-foreground">Remarks</p>
                  <p className="mt-1 text-sm">{selectedTransaction.remarks}</p>
                </div>
              )}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setDetailsOpen(false)}
                >
                  Close
                </Button>
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => {
                    setDetailsOpen(false);
                    setPage(1);
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  Refresh List
                </Button>
                {(selectedTransaction.status === "issued" || selectedTransaction.status === "overdue") && (
                  <Button
                    className="gap-2"
                    onClick={handleReturnNow}
                    disabled={returnBook.isPending}
                  >
                    {returnBook.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowRightLeft className="h-4 w-4" />
                    )}
                    Return Book
                  </Button>
                )}
                {selectedTransaction.fineAmount > 0 && !selectedTransaction.isFinePaid && (
                  <Button
                    variant="secondary"
                    className="gap-2"
                    onClick={handlePayFine}
                    disabled={payFine.isPending}
                  >
                    {payFine.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Receipt className="h-4 w-4" />
                    )}
                    Mark Fine Paid
                  </Button>
                )}
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
