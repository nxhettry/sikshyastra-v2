"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Scan,
  Search,
  Book,
  User,
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle,
  DollarSign,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  useTransactionByBarcode,
  useTransactions,
  useReturnBook,
  type LibraryTransaction,
} from "@/hooks/library/useTransactions";
import { bsSuffix } from "@/lib/bs-format";

type ReturnOutcome = "returned" | "damaged" | "lost";

const returnFormSchema = z.object({
  barcode: z.string().min(1, "Book barcode is required"),
});

type ReturnFormData = z.infer<typeof returnFormSchema>;

interface Transaction {
  _id: string;
  barcode: string;
  issueDate: string;
  dueDate: string;
  user: {
    _id: string;
    fullname: string;
    email: string;
    phone: string;
    role: string;
  };
  book: {
    _id: string;
    title: string;
    author: string;
    isbn?: string;
    coverImage?: string;
    category: { name: string };
  };
  issuedBy: {
    fullname: string;
  };
  potentialFine: number;
  overdueDays: number;
}

export function BookReturnPage() {
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [isReturning, setIsReturning] = useState(false);
  const [returnNotes, setReturnNotes] = useState("");
  const [conditionNotes, setConditionNotes] = useState("");
  const [outcome, setOutcome] = useState<ReturnOutcome>("returned");
  const [fineOverride, setFineOverride] = useState<string>("");
  const [replacementCost, setReplacementCost] = useState<string>("");
  const [billToLedger, setBillToLedger] = useState(true);
  const [bookNameInput, setBookNameInput] = useState("");
  const [bookNameQuery, setBookNameQuery] = useState("");
  const [shouldSearchBooksByName, setShouldSearchBooksByName] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
  } = useForm<ReturnFormData>({
    resolver: zodResolver(returnFormSchema),
  });

  const barcode = watch("barcode");
  const {
    data: transactionData,
    isLoading: isSearching,
    error,
  } = useTransactionByBarcode(barcode);
  const returnBook = useReturnBook();

  // Book title/author search — matches currently issued/overdue loans so
  // staff can find the active transaction to return without knowing the
  // exact barcode. Not filtered server-side by status (the list endpoint
  // only supports one status value), so we filter the still-outstanding
  // loans out of the matched set here.
  const { data: bookNameMatches = [], isLoading: isSearchingBookByName } =
    useTransactions(
      { search: bookNameQuery, limit: 50 },
      { enabled: shouldSearchBooksByName },
    );
  const activeBookNameMatches = bookNameMatches.filter(
    (t) => t.status === "issued" || t.status === "overdue",
  );

  useEffect(() => {
    if (transactionData) {
      const now = new Date();
      const dueDate = new Date(transactionData.dueDate);
      const overdueDays = Math.max(
        0,
        Math.ceil((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)),
      );
      const finePerDay = 10;

      setTransaction({
        _id: transactionData._id,
        barcode: transactionData.copyBarcode,
        issueDate: new Date(transactionData.issueDate).toDateString(),
        dueDate: new Date(transactionData.dueDate).toDateString(),
        user: transactionData.user as Transaction["user"],
        book: transactionData.book as Transaction["book"],
        issuedBy: { fullname: "Admin" },
        potentialFine: overdueDays * finePerDay,
        overdueDays,
      });
    } else if (error) {
      setTransaction(null);
      if (barcode && barcode.length >= 3) {
        toast.error("No active transaction found for this barcode");
      }
    }
  }, [transactionData, error, barcode]);

  // Debounce book title/author search
  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      const normalizedBookName = bookNameInput.trim();
      if (normalizedBookName.length >= 2) {
        setBookNameQuery(normalizedBookName);
        setShouldSearchBooksByName(true);
      } else {
        setShouldSearchBooksByName(false);
      }
    }, 300);

    return () => clearTimeout(delayedSearch);
  }, [bookNameInput]);

  const selectTransactionByName = (t: LibraryTransaction) => {
    setValue("barcode", t.copyBarcode, { shouldValidate: true });
    setBookNameInput(
      typeof t.book === "string" ? t.copyBarcode : t.book.title,
    );
    setShouldSearchBooksByName(false);
  };

  const handleBarcodeKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
    }
  };

  const overrideFineNumber = fineOverride === "" ? null : Number(fineOverride);
  const replacementCostNumber = replacementCost === "" ? 0 : Number(replacementCost);
  const computedFine = transaction?.potentialFine ?? 0;
  const effectiveFine =
    overrideFineNumber !== null && Number.isFinite(overrideFineNumber)
      ? Math.max(0, overrideFineNumber)
      : computedFine;
  const totalCharge =
    effectiveFine + (outcome !== "returned" ? Math.max(0, replacementCostNumber) : 0);

  const onSubmit = async (data: ReturnFormData) => {
    if (!transaction) {
      toast.error("No active transaction found");
      return;
    }

    if (outcome === "lost" && replacementCostNumber <= 0) {
      toast.error("Enter the replacement cost for the lost copy");
      return;
    }

    setIsReturning(true);
    try {
      await returnBook.mutateAsync({
        transactionId: transaction._id,
        outcome,
        fineAmount:
          overrideFineNumber !== null && Number.isFinite(overrideFineNumber)
            ? Math.max(0, overrideFineNumber)
            : undefined,
        replacementCost:
          outcome === "returned" ? 0 : Math.max(0, replacementCostNumber),
        billToStudentLedger: billToLedger,
        returnNotes,
        conditionNotes,
      });

      let message: string;
      if (outcome === "lost") {
        message = billToLedger
          ? `Marked as lost · NPR ${totalCharge} billed to student ledger`
          : `Marked as lost · NPR ${totalCharge} fine recorded`;
      } else if (outcome === "damaged") {
        message = billToLedger
          ? `Returned damaged · NPR ${totalCharge} billed to student ledger`
          : `Returned damaged · NPR ${totalCharge} fine recorded`;
      } else if (totalCharge > 0) {
        message = billToLedger
          ? `Returned with NPR ${totalCharge} fine — billed to student ledger`
          : `Returned with NPR ${totalCharge} fine`;
      } else {
        message = "Book returned successfully";
      }

      toast.success(message);

      reset();
      setTransaction(null);
      setReturnNotes("");
      setConditionNotes("");
      setOutcome("returned");
      setFineOverride("");
      setReplacementCost("");
      setBillToLedger(true);
    } catch (error: any) {
      console.error("Error returning book:", error);
      toast.error(error?.message || "Failed to return book");
    } finally {
      setIsReturning(false);
    }
  };

  const calculateBorrowDuration = () => {
    if (!transaction) return 0;
    const issueDate = new Date(transaction.issueDate);
    const now = new Date();
    return Math.ceil(
      (now.getTime() - issueDate.getTime()) / (1000 * 60 * 60 * 24),
    );
  };

  const isOverdue = transaction && transaction.overdueDays > 0;

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Find Book to Return */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scan className="h-5 w-5" />
              Find Book to Return
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="bookName">Search by Title / Author</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  id="bookName"
                  value={bookNameInput}
                  onChange={(e) => setBookNameInput(e.target.value)}
                  placeholder="Search by book title or author..."
                  className="pl-10"
                  autoComplete="off"
                />
                {isSearchingBookByName && (
                  <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin" />
                )}
              </div>

              {shouldSearchBooksByName && activeBookNameMatches.length > 0 && (
                <div className="border rounded-lg max-h-56 overflow-y-auto">
                  {activeBookNameMatches.map((t) => {
                    const book =
                      typeof t.book === "string" ? null : t.book;
                    const borrower =
                      typeof t.user === "string" ? null : t.user;
                    return (
                      <div
                        key={t._id}
                        className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                        onClick={() => selectTransactionByName(t)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">
                              {book?.title ?? "Unknown book"}
                            </p>
                            <p className="text-sm text-gray-500">
                              {book?.author ? `by ${book.author} · ` : ""}
                              {borrower?.fullname ?? "Unknown borrower"}
                            </p>
                            <p className="text-xs text-gray-400 font-mono mt-0.5">
                              {t.copyBarcode}
                            </p>
                          </div>
                          {t.status === "overdue" && (
                            <Badge
                              className="bg-red-100 text-red-800"
                              variant="secondary"
                            >
                              Overdue
                            </Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {shouldSearchBooksByName &&
                !isSearchingBookByName &&
                activeBookNameMatches.length === 0 && (
                  <p className="text-sm text-gray-500">
                    No outstanding loans found for &quot;{bookNameQuery}&quot;
                  </p>
                )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="barcode">Or Enter Book Barcode</Label>
              <div className="relative">
                <Scan className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  id="barcode"
                  {...register("barcode")}
                  placeholder="Scan barcode or enter manually (LIB-YYYY-NNN)"
                  className="pl-10"
                  onKeyDown={handleBarcodeKeyDown}
                />
                {isSearching && (
                  <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin" />
                )}
              </div>
              {errors.barcode && (
                <p className="text-sm text-red-600">{errors.barcode.message}</p>
              )}
            </div>

            {barcode && !transaction && !isSearching && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  No active transaction found for barcode: {barcode}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Transaction Details */}
        {transaction && (
          <div className="space-y-6">
            {/* Status Banner */}
            {isOverdue ? (
              <Alert className="border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">
                  <strong>Overdue Book:</strong> This book is{" "}
                  {transaction.overdueDays} day(s) overdue. Fine: NPR{" "}
                  {transaction.potentialFine}
                </AlertDescription>
              </Alert>
            ) : (
              <Alert className="border-green-200 bg-green-50">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  <strong>On Time Return:</strong> No fine applicable for this
                  return
                </AlertDescription>
              </Alert>
            )}

            {/* Book and User Information */}
            <div className="grid gap-6 md:grid-cols-2">
              {/* Book Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Book className="h-5 w-5" />
                    Book Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-4">
                    {transaction.book.coverImage ? (
                      <img
                        src={transaction.book.coverImage}
                        alt={transaction.book.title}
                        className="w-20 h-28 object-cover rounded-lg border"
                      />
                    ) : (
                      <div className="w-20 h-28 bg-gray-100 rounded-lg border flex items-center justify-center">
                        <Book className="h-8 w-8 text-gray-400" />
                      </div>
                    )}

                    <div className="flex-1 space-y-2">
                      <h3 className="font-semibold">
                        {transaction.book.title}
                      </h3>
                      <p className="text-gray-600">
                        by {transaction.book.author}
                      </p>

                      <div className="space-y-1">
                        <Badge variant="outline">
                          {transaction.book.category.name}
                        </Badge>
                        {transaction.book.isbn && (
                          <p className="text-xs text-gray-500">
                            ISBN: {transaction.book.isbn}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-1">
                    <p className="text-sm text-gray-600">Barcode:</p>
                    <p className="font-mono font-medium">
                      {transaction.barcode}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Borrower Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Borrower Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-600">Name:</p>
                      <p className="font-medium">{transaction.user.fullname}</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600">Email:</p>
                      <p className="font-medium">{transaction.user.email}</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600">Phone:</p>
                      <p className="font-medium">{transaction.user.phone}</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600">Role:</p>
                      <Badge
                        className={`${
                          transaction.user.role === "student"
                            ? "bg-blue-100 text-blue-800"
                            : transaction.user.role === "teacher"
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                        }`}
                        variant="secondary"
                      >
                        {transaction.user.role}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Borrow Period Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Borrow Period Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-blue-600" />
                      <p className="text-xs text-gray-500 uppercase tracking-wide">
                        Issue Date
                      </p>
                    </div>
                    <p className="font-semibold">
                      {new Date(transaction.issueDate).toLocaleDateString()}
                      {bsSuffix(transaction.issueDate)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(transaction.issueDate).toLocaleTimeString()}
                    </p>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar
                        className={`h-4 w-4 ${isOverdue ? "text-red-600" : "text-orange-600"}`}
                      />
                      <p className="text-xs text-gray-500 uppercase tracking-wide">
                        Due Date
                      </p>
                    </div>
                    <p
                      className={`font-semibold ${isOverdue ? "text-red-600" : "text-orange-600"}`}
                    >
                      {new Date(transaction.dueDate).toLocaleDateString()}
                      {bsSuffix(transaction.dueDate)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(transaction.dueDate).toLocaleTimeString()}
                    </p>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-4 w-4 text-green-600" />
                      <p className="text-xs text-gray-500 uppercase tracking-wide">
                        Total Days
                      </p>
                    </div>
                    <p className="font-semibold">
                      {calculateBorrowDuration()} days
                    </p>
                    <p className="text-xs text-gray-500">Borrowed period</p>
                  </div>

                  <div
                    className={`p-4 border rounded-lg ${isOverdue ? "bg-red-50 border-red-200" : "bg-green-50 border-green-200"}`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <DollarSign
                        className={`h-4 w-4 ${isOverdue ? "text-red-600" : "text-green-600"}`}
                      />
                      <p className="text-xs text-gray-500 uppercase tracking-wide">
                        Fine Amount
                      </p>
                    </div>
                    <p
                      className={`font-semibold text-lg ${isOverdue ? "text-red-600" : "text-green-600"}`}
                    >
                      NPR {transaction.potentialFine}
                    </p>
                    <p className="text-xs text-gray-500">
                      {isOverdue
                        ? `${transaction.overdueDays} day(s) overdue`
                        : "No fine"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Return Outcome */}
            <Card>
              <CardHeader>
                <CardTitle>Return Outcome</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {([
                    {
                      key: "returned" as ReturnOutcome,
                      label: "Returned in good order",
                      sub: "Copy back on shelf",
                      icon: CheckCircle2,
                      activeBg: "bg-emerald-50 border-emerald-400 ring-emerald-200",
                      iconColor: "text-emerald-600",
                    },
                    {
                      key: "damaged" as ReturnOutcome,
                      label: "Damaged",
                      sub: "Returned but damaged",
                      icon: AlertTriangle,
                      activeBg: "bg-amber-50 border-amber-400 ring-amber-200",
                      iconColor: "text-amber-600",
                    },
                    {
                      key: "lost" as ReturnOutcome,
                      label: "Lost",
                      sub: "Copy not returned",
                      icon: XCircle,
                      activeBg: "bg-red-50 border-red-400 ring-red-200",
                      iconColor: "text-red-600",
                    },
                  ] as const).map((opt) => {
                    const Icon = opt.icon;
                    const active = outcome === opt.key;
                    return (
                      <button
                        type="button"
                        key={opt.key}
                        onClick={() => setOutcome(opt.key)}
                        className={`text-left p-3 rounded-lg border-2 transition-all ${
                          active
                            ? `${opt.activeBg} ring-2`
                            : "bg-white border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <Icon
                          className={`h-5 w-5 mb-2 ${
                            active ? opt.iconColor : "text-gray-400"
                          }`}
                        />
                        <p className="text-sm font-medium text-gray-900">
                          {opt.label}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">{opt.sub}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fineOverride">
                      Overdue Fine (NPR)
                    </Label>
                    <Input
                      id="fineOverride"
                      type="number"
                      min="0"
                      placeholder={`Auto: ${computedFine}`}
                      value={fineOverride}
                      onChange={(e) => setFineOverride(e.target.value)}
                    />
                    <p className="text-xs text-gray-500">
                      Auto-calculated from due date. Override to waive or
                      adjust.
                    </p>
                  </div>

                  {outcome !== "returned" && (
                    <div className="space-y-2">
                      <Label htmlFor="replacementCost">
                        {outcome === "lost"
                          ? "Replacement Cost (NPR) *"
                          : "Damage / Repair Cost (NPR)"}
                      </Label>
                      <Input
                        id="replacementCost"
                        type="number"
                        min="0"
                        placeholder="0"
                        value={replacementCost}
                        onChange={(e) => setReplacementCost(e.target.value)}
                        className={
                          outcome === "lost" && replacementCostNumber <= 0
                            ? "border-red-500 ring-2 ring-red-200 focus-visible:ring-red-300"
                            : ""
                        }
                      />
                      <p className="text-xs text-gray-500">
                        {outcome === "lost"
                          ? "Required. Charged to the student."
                          : "Optional. Charged to the student if entered."}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="conditionNotes">Condition Notes</Label>
                  <Textarea
                    id="conditionNotes"
                    placeholder={
                      outcome === "damaged"
                        ? "Describe the damage..."
                        : outcome === "lost"
                        ? "What did the borrower report? (optional)"
                        : "Anything to note about this copy? (optional)"
                    }
                    value={conditionNotes}
                    onChange={(e) => setConditionNotes(e.target.value)}
                    rows={2}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="returnNotes">Return Notes</Label>
                  <Textarea
                    id="returnNotes"
                    placeholder="Internal notes about this return (optional)"
                    value={returnNotes}
                    onChange={(e) => setReturnNotes(e.target.value)}
                    rows={2}
                  />
                </div>

                {totalCharge > 0 && (
                  <div className="flex items-start gap-3 p-3 rounded-lg border border-amber-200 bg-amber-50">
                    <Checkbox
                      id="billToLedger"
                      checked={billToLedger}
                      onCheckedChange={(c) => setBillToLedger(c === true)}
                      className="mt-0.5"
                    />
                    <div className="flex-1">
                      <Label
                        htmlFor="billToLedger"
                        className="text-sm font-medium text-amber-900 cursor-pointer"
                      >
                        Bill NPR {totalCharge} to student's accounting ledger
                      </Label>
                      <p className="text-xs text-amber-800 mt-0.5">
                        Posts a charge to the student's active admission and a
                        balanced GL voucher (DR Receivable / CR Library Fines &
                        Fees). Uncheck to record only on this transaction.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Additional Information */}
            <Card>
              <CardHeader>
                <CardTitle>Additional Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="text-sm">
                  <span className="text-gray-600">Issued by:</span>
                  <span className="font-medium ml-2">
                    {transaction.issuedBy.fullname}
                  </span>
                </div>

                <div className="text-sm">
                  <span className="text-gray-600">Return Date:</span>
                  <span className="font-medium ml-2">
                    {new Date().toLocaleDateString()}
                    {bsSuffix(new Date())}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  reset();
                  setTransaction(null);
                }}
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={isReturning}
                className={`gap-2 ${
                  outcome === "lost"
                    ? "bg-red-600 hover:bg-red-700"
                    : outcome === "damaged"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : isOverdue
                    ? "bg-red-600 hover:bg-red-700"
                    : ""
                }`}
              >
                {isReturning && <Loader2 className="h-4 w-4 animate-spin" />}
                {outcome === "lost"
                  ? `Mark Lost${
                      totalCharge > 0 ? ` & Charge NPR ${totalCharge}` : ""
                    }`
                  : outcome === "damaged"
                  ? `Return Damaged${
                      totalCharge > 0 ? ` & Charge NPR ${totalCharge}` : ""
                    }`
                  : totalCharge > 0
                  ? `Return & Collect Fine (NPR ${totalCharge})`
                  : "Return Book"}
              </Button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
