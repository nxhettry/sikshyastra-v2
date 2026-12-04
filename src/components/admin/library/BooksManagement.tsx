"use client";

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  PrinterIcon,
  BarChart3,
  Filter,
  Upload
} from 'lucide-react';
import type { Book, BooksResponse } from '@/hooks/library/useBooks';
import { apiClient } from '@/lib/api/client';
import { BookFormDialog } from './BookFormDialog';
import { BookViewDialog } from './BookViewDialog';
import { PrintLabelsDialog } from './PrintLabelsDialog';
import { BookBulkUploadDialog } from '@/app/admin/library/components/BookBulkUploadDialog';

interface BooksManagementProps {
  shouldCreateBook?: boolean;
  onBookCreated?: () => void;
}

function useDebounce(value: string, delay = 1500): string {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

export function BooksManagement({ shouldCreateBook, onBookCreated }: BooksManagementProps = {}) {
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery.trim(), 1500);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const lastRequestKeyRef = useRef('');
  const lastRequestAtRef = useRef(0);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [showBulkUploadDialog, setShowBulkUploadDialog] = useState(false);
  const [selectedBook, setSelectedBook] = useState<any>(null);

  useEffect(() => {
    let isCancelled = false;

    const fetchBooks = async () => {
      setIsLoading(true);

      try {
        const searchParams = new URLSearchParams();
        if (debouncedSearchQuery) searchParams.append('search', debouncedSearchQuery);
        if (selectedCategory) searchParams.append('category', selectedCategory);

        const queryString = searchParams.toString();
        const requestKey = queryString || '__all__';
        const now = Date.now();

        // Prevent immediate duplicate calls for the same query key.
        if (lastRequestKeyRef.current === requestKey && now - lastRequestAtRef.current < 800) {
          return;
        }

        lastRequestKeyRef.current = requestKey;
        lastRequestAtRef.current = now;
        const endpoint = `/admin/library/books${queryString ? `?${queryString}` : '?'}`;
        const response = await apiClient.get<BooksResponse>(endpoint);

        if (!isCancelled) {
          setBooks(response.books ?? []);
        }
      } catch (error) {
        if (!isCancelled) {
          setBooks([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchBooks();

    return () => {
      isCancelled = true;
    };
  }, [debouncedSearchQuery, selectedCategory]);

  // Handle external trigger for creating book
  useEffect(() => {
    if (shouldCreateBook) {
      handleCreateBook();
      onBookCreated?.();
    }
  }, [shouldCreateBook]);

  const handleCreateBook = () => {
    setSelectedBook(null);
    setShowCreateDialog(true);
  };

  const handleEditBook = (book: any) => {
    setSelectedBook(book);
    setShowEditDialog(true);
  };

  const handleViewBook = (book: any) => {
    setSelectedBook(book);
    setShowViewDialog(true);
  };

  const handlePrintLabels = (book: any) => {
    setSelectedBook(book);
    setShowPrintDialog(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-100 text-green-800';
      case 'issued': return 'bg-blue-100 text-blue-800';
      case 'damaged': return 'bg-red-100 text-red-800';
      case 'lost': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Refetch helper for bulk import success
  const refetchBooks = useRef<() => void>(() => {});
  useEffect(() => {
    // expose refetch via closure; the fetchBooks effect already handles debouncedSearchQuery
    refetchBooks.current = () => {
      lastRequestKeyRef.current = "";
      lastRequestAtRef.current = 0;
      // trigger by toggling search? simplest: reset books and re-run effect via dummy state not needed — force via window reload mimic: call api directly
      const run = async () => {
        setIsLoading(true);
        try {
          const searchParams = new URLSearchParams();
          if (debouncedSearchQuery) searchParams.append("search", debouncedSearchQuery);
          if (selectedCategory) searchParams.append("category", selectedCategory);
          const queryString = searchParams.toString();
          const endpoint = `/admin/library/books${queryString ? `?${queryString}` : "?"}`;
          const response = await apiClient.get<BooksResponse>(endpoint);
          setBooks(response.books ?? []);
        } catch {
          setBooks([]);
        } finally {
          setIsLoading(false);
        }
      };
      run();
    };
  }, [debouncedSearchQuery, selectedCategory]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Books Management</h1>
          <p className="text-muted-foreground">
            Manage your library's book collection, create new entries, and track copies
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowBulkUploadDialog(true)} className="gap-2">
            <Upload className="h-4 w-4" />
            Bulk Upload
          </Button>
          <Button onClick={handleCreateBook} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Book
          </Button>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search books by title, author, ISBN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline" className="gap-2">
              <Filter className="h-4 w-4" />
              Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Books Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {books?.map((book: Book) => (
          <Card key={book._id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start gap-3">
                {book.coverImage ? (
                  <img 
                    src={book.coverImage} 
                    alt={book.title}
                    className="w-16 h-20 object-cover rounded-lg"
                  />
                ) : (
                  <div className="w-16 h-20 bg-gray-100 rounded-lg flex items-center justify-center">
                    <BarChart3 className="h-6 w-6 text-gray-400" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-lg line-clamp-2">{book.title}</CardTitle>
                  <CardDescription className="text-sm">
                    by {book.author}
                  </CardDescription>
                  {book.isbn && (
                    <p className="text-xs text-muted-foreground mt-1">
                      ISBN: {book.isbn}
                    </p>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Book Stats */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Total Copies</p>
                  <p className="font-semibold text-lg">{book.totalCopies}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Available</p>
                  <p className="font-semibold text-lg text-green-600">{book.availableCopies}</p>
                </div>
              </div>

              {/* Status Badges */}
              <div className="flex flex-wrap gap-2">
                {book.copies?.slice(0, 3).map((copy: any, index: number) => (
                  <Badge 
                    key={index} 
                    className={getStatusColor(copy.status)}
                    variant="secondary"
                  >
                    {copy.status}
                  </Badge>
                ))}
                {book.copies?.length > 3 && (
                  <Badge variant="outline">
                    +{book.copies.length - 3} more
                  </Badge>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => handleViewBook(book)}
                  className="flex-1"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => handleEditBook(book)}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => handlePrintLabels(book)}
                >
                  <PrinterIcon className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State */}
      {!isLoading && (!books || books.length === 0) && (
        <Card className="py-16">
          <CardContent className="text-center">
            <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No books found</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery 
                ? "No books match your search criteria"  
                : "Start by adding your first book to the library"
              }
            </p>
            {!searchQuery && (
              <Button onClick={handleCreateBook} className="gap-2">
                <Plus className="h-4 w-4" />
                Add First Book
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Dialogs */}
      {showCreateDialog && (
        <BookFormDialog 
          open={showCreateDialog}
          onOpenChange={setShowCreateDialog}
          book={null}
          mode="create"
          onSuccess={() => refetchBooks.current()}
        />
      )}

      {showEditDialog && selectedBook && (
        <BookFormDialog 
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          book={selectedBook}
          mode="edit"
          onSuccess={() => refetchBooks.current()}
        />
      )}

      {showViewDialog && selectedBook && (
        <BookViewDialog 
          open={showViewDialog}
          onOpenChange={setShowViewDialog}
          book={selectedBook}
          onEdit={() => {
            setShowViewDialog(false);
            handleEditBook(selectedBook);
          }}
          onPrintLabels={() => {
            setShowViewDialog(false);
            setShowPrintDialog(true);
          }}
        />
      )}

      {showPrintDialog && selectedBook && (
        <PrintLabelsDialog
          open={showPrintDialog}
          onOpenChange={setShowPrintDialog}
          book={selectedBook}
        />
      )}

      <BookBulkUploadDialog open={showBulkUploadDialog} onOpenChange={setShowBulkUploadDialog} />
    </div>
  );
}
