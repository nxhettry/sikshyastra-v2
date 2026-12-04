"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Search, Scan, User, Book, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useSearchUsers, useUserActiveBooks } from "@/hooks/library/useUsers";
import {
  useIssueBook,
  useSearchBookByBarcode,
} from "@/hooks/library/useTransactions";
import { useBooks, type Book as CatalogBook } from "@/hooks/library/useBooks";
import { bsSuffix } from "@/lib/bs-format";

const issueFormSchema = z.object({
  userSearch: z.string().min(1, "Search for a user"),
  barcode: z.string().min(1, "Book barcode is required"),
});

type IssueFormData = z.infer<typeof issueFormSchema>;

interface User {
  _id: string;
  fullname: string;
  email: string;
  phone: string;
  role: string;
  address?: string;
}

interface Book {
  _id: string;
  title: string;
  author: string;
  isbn?: string;
  coverImage?: string;
  category: { name: string };
}

interface BookCopy {
  barcode: string;
  status: string;
  location?: string;
  book: Book;
}

export function BookIssuePage() {
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [scannedBook, setScannedBook] = useState<BookCopy | null>(null);
  const [isSearchingBook, setIsSearchingBook] = useState(false);
  const [isIssuing, setIsIssuing] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [shouldSearchUsers, setShouldSearchUsers] = useState(false);
  const [bookNameInput, setBookNameInput] = useState("");
  const [bookNameQuery, setBookNameQuery] = useState("");
  const [shouldSearchBooksByName, setShouldSearchBooksByName] = useState(false);
  const lastSearchedBarcodeRef = useRef("");

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
  } = useForm<IssueFormData>({
    resolver: zodResolver(issueFormSchema),
    defaultValues: {
      userSearch: "",
      barcode: "",
    },
  });

  const userSearch = watch("userSearch") ?? "";
  const barcode = watch("barcode") ?? "";

  // API Hooks
  const { data: searchResults = [], isLoading: isSearchingUser } =
    useSearchUsers(userSearchQuery, shouldSearchUsers);
  const { data: userActiveData } = useUserActiveBooks(selectedUser?._id || "");
  const issueBook = useIssueBook();
  const searchBookByBarcode = useSearchBookByBarcode();
  const { data: bookNameResults = [], isLoading: isSearchingBookByName } = useBooks(
    bookNameQuery,
    undefined,
    { limit: 8 },
    { enabled: shouldSearchBooksByName, debounceMs: 0 },
  );

  // Handle barcode search
  const handleBarcodeSearch = async (rawBarcode?: string) => {
    const normalizedBarcode = (rawBarcode ?? barcode ?? "").trim();

    if (!normalizedBarcode) {
      toast.error("Please enter a barcode");
      return;
    }

    if (lastSearchedBarcodeRef.current === normalizedBarcode) {
      return;
    }

    lastSearchedBarcodeRef.current = normalizedBarcode;

    setIsSearchingBook(true);
    try {
      const result = await searchBookByBarcode.mutateAsync(normalizedBarcode);

      if (result.copy.status !== "available") {
        toast.error(`Book is ${result.copy.status} and cannot be issued`);
        setScannedBook(null);
        return;
      }

      setScannedBook({
        barcode: result.copy.barcode,
        status: result.copy.status,
        location: result.copy.shelfLocation,
        book: result.book,
      });
      toast.success("Book found and available for issue");
    } catch (error) {
      console.error("Error searching book:", error);
      toast.error("Book not found or error occurred");
      setScannedBook(null);
      lastSearchedBarcodeRef.current = "";
    } finally {
      setIsSearchingBook(false);
    }
  };

  // Debounce user search
  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      const normalizedUserSearch = userSearch.trim();
      if (normalizedUserSearch.length >= 2) {
        setUserSearchQuery(normalizedUserSearch);
        setShouldSearchUsers(true);
      } else {
        setShouldSearchUsers(false);
      }
    }, 300);

    return () => clearTimeout(delayedSearch);
  }, [userSearch]);

  // Search book when barcode changes
  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      const normalizedBarcode = barcode.trim();
      if (normalizedBarcode.length >= 3) {
        handleBarcodeSearch(normalizedBarcode);
      } else {
        setScannedBook(null);
        lastSearchedBarcodeRef.current = "";
      }
    }, 500);

    return () => clearTimeout(delayedSearch);
  }, [barcode]);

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

  const selectUser = async (user: User) => {
    setSelectedUser(user);
    setShouldSearchUsers(false);
    setUserSearchQuery(user.fullname);
    setValue("userSearch", user.fullname);
  };

  const selectBookByName = (book: CatalogBook) => {
    const availableCopy = book.copies?.find((c) => c.status === "available");
    if (!availableCopy) {
      toast.error(`No available copies of "${book.title}" right now`);
      return;
    }

    const categoryName =
      typeof book.category === "string" ? book.category : book.category?.name ?? "";

    // Pre-mark this barcode as already searched so the barcode-watching
    // effect doesn't fire a redundant lookup once we populate the field below.
    lastSearchedBarcodeRef.current = availableCopy.barcode;
    setValue("barcode", availableCopy.barcode, { shouldValidate: true });
    setScannedBook({
      barcode: availableCopy.barcode,
      status: availableCopy.status,
      location: availableCopy.location,
      book: {
        _id: book._id,
        title: book.title,
        author: book.author,
        isbn: book.isbn,
        coverImage: book.coverImage,
        category: { name: categoryName },
      },
    });
    setBookNameInput(book.title);
    setShouldSearchBooksByName(false);
    toast.success("Book selected and available for issue");
  };

  const handleBarcodeKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleBarcodeSearch();
    }
  };

  const onSubmit = async (data: IssueFormData) => {
    if (!selectedUser || !scannedBook) {
      toast.error("Please select a user and scan a book");
      return;
    }

    setIsIssuing(true);
    try {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 14); // 14 days loan period (should come from settings)

      await issueBook.mutateAsync({
        userId: selectedUser._id,
        barcode: scannedBook.barcode,
        dueDate,
      });

      toast.success(
        `Book "${scannedBook.book.title}" issued to ${selectedUser.fullname}`,
      );

      // Reset form
      reset();
      setSelectedUser(null);
      setScannedBook(null);
      lastSearchedBarcodeRef.current = "";
    } catch (error: any) {
      console.error("Error issuing book:", error);
      toast.error(error?.message || "Failed to issue book");
    } finally {
      setIsIssuing(false);
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "student":
        return "bg-blue-100 text-blue-800";
      case "teacher":
        return "bg-green-100 text-green-800";
      case "staff":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* User Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Select User
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="userSearch">Search User</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  id="userSearch"
                  {...register("userSearch")}
                  placeholder="Search by name, email, or phone..."
                  className="pl-10"
                  autoComplete="off"
                />
                {isSearchingUser && (
                  <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin" />
                )}
              </div>
              {errors.userSearch && (
                <p className="text-sm text-red-600">
                  {errors.userSearch.message}
                </p>
              )}
            </div>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="border rounded-lg max-h-48 overflow-y-auto">
                {searchResults.map((user) => (
                  <div
                    key={user._id}
                    className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                    onClick={() => selectUser(user)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{user.fullname}</p>
                        <p className="text-sm text-gray-500">
                          {user.email} • {user.phone}
                        </p>
                      </div>
                      <Badge
                        className={getRoleColor(user.role)}
                        variant="secondary"
                      >
                        {user.role}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Selected User */}
            {selectedUser && (
              <Card className="bg-green-50 border-green-200">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                        <User className="h-5 w-5 text-green-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">
                          {selectedUser.fullname}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {selectedUser.email}
                        </p>
                        <p className="text-sm text-gray-600">
                          {selectedUser.phone}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge
                        className={getRoleColor(selectedUser.role)}
                        variant="secondary"
                      >
                        {selectedUser.role}
                      </Badge>
                      <p className="text-sm text-gray-600 mt-1">
                        Active Books: {userActiveData?.activeBooks || 0}/5
                      </p>
                      {userActiveData?.totalFines &&
                        userActiveData.totalFines > 0 && (
                          <p className="text-sm text-red-600 mt-1">
                            Pending Fines: NPR {userActiveData.totalFines}
                          </p>
                        )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>

        {/* Book Search */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scan className="h-5 w-5" />
              Find Book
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

              {shouldSearchBooksByName && bookNameResults.length > 0 && (
                <div className="border rounded-lg max-h-48 overflow-y-auto">
                  {bookNameResults.map((book) => (
                    <div
                      key={book._id}
                      className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                      onClick={() => selectBookByName(book)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{book.title}</p>
                          <p className="text-sm text-gray-500">
                            by {book.author}
                          </p>
                        </div>
                        <Badge
                          className={
                            book.availableCopies > 0
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-600"
                          }
                          variant="secondary"
                        >
                          {book.availableCopies}/{book.totalCopies} available
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {shouldSearchBooksByName &&
                !isSearchingBookByName &&
                bookNameResults.length === 0 && (
                  <p className="text-sm text-gray-500">
                    No books found for &quot;{bookNameQuery}&quot;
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
                {isSearchingBook && (
                  <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin" />
                )}
              </div>
              {errors.barcode && (
                <p className="text-sm text-red-600">{errors.barcode.message}</p>
              )}
            </div>

            {/* Scanned Book Details */}
            {scannedBook && (
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="pt-4">
                  <div className="flex gap-4">
                    {scannedBook.book.coverImage ? (
                      <img
                        src={scannedBook.book.coverImage}
                        alt={scannedBook.book.title}
                        className="w-16 h-20 object-cover rounded-lg"
                      />
                    ) : (
                      <div className="w-16 h-20 bg-gray-200 rounded-lg flex items-center justify-center">
                        <Book className="h-8 w-8 text-gray-400" />
                      </div>
                    )}

                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">
                        {scannedBook.book.title}
                      </h3>
                      <p className="text-gray-600">
                        by {scannedBook.book.author}
                      </p>
                      <div className="flex items-center gap-4 mt-2">
                        <Badge variant="outline">
                          {scannedBook.book.category.name}
                        </Badge>
                        <Badge
                          className="bg-green-100 text-green-800"
                          variant="secondary"
                        >
                          {scannedBook.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                        <span>Barcode: {scannedBook.barcode}</span>
                        {scannedBook.location && (
                          <span>Location: {scannedBook.location}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>

        {/* Issue Summary & Action */}
        {selectedUser && scannedBook && (
          <Card className="border-green-200 bg-green-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-800">
                <CheckCircle className="h-5 w-5" />
                Ready to Issue
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Borrower:</p>
                  <p className="font-medium">{selectedUser.fullname}</p>
                </div>
                <div>
                  <p className="text-gray-600">Book:</p>
                  <p className="font-medium">{scannedBook.book.title}</p>
                </div>
                <div>
                  <p className="text-gray-600">Issue Date:</p>
                  <p className="font-medium">
                    {new Date().toLocaleDateString()}
                    {bsSuffix(new Date())}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Due Date:</p>
                  <p className="font-medium">
                    {new Date(
                      Date.now() + 14 * 24 * 60 * 60 * 1000,
                    ).toLocaleDateString()}
                    {bsSuffix(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000))}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    reset();
                    setSelectedUser(null);
                    setScannedBook(null);
                  }}
                >
                  Reset
                </Button>
                <Button type="submit" disabled={isIssuing} className="gap-2">
                  {isIssuing && <Loader2 className="h-4 w-4 animate-spin" />}
                  Issue Book
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </form>
    </div>
  );
}
