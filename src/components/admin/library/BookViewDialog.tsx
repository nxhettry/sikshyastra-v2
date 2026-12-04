"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Book,
  Calendar,
  Globe,
  Hash,
  MapPin,
  User,
  FileText,
  Building,
  BarChart3,
  Printer,
  Edit
} from 'lucide-react';
import { bsSuffix } from '@/lib/bs-format';
import { adYearToBsYear, parseAdInputValue } from '@/lib/calendar-date';
import type { BookCopy } from '@/hooks/library/useBooks';

/** Pairs an AD "YYYY-MM-DD" acquisition day with its BS equivalent.
 *
 *  `bsSuffix` is the app-wide display helper, but it does `new Date(ad)` on a
 *  string — fine for the ISO instants other call sites pass it (e.g.
 *  `transaction.issueDate`), wrong for a bare calendar day. Feeding it the
 *  local-midnight Date from `parseAdInputValue` keeps the same helper and the
 *  same Devanagari output while staying correct in any timezone. */
const acquisitionDayLabel = (value: string) =>
  `${value}${bsSuffix(parseAdInputValue(value) ?? undefined)}`;

interface BookViewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book?: any;
  onPrintLabels?: () => void;
  onEdit: () => void;
}

export function BookViewDialog({ open, onOpenChange, book, onPrintLabels, onEdit }: BookViewDialogProps) {
  if (!book) return null;

  const getDisplayValue = (value: unknown) => {
    if (value == null || value === "") return null;
    if (typeof value === "string" || typeof value === "number") return String(value);
    if (typeof value === "object") {
      const record = value as Record<string, unknown>;
      if (typeof record.name === "string") return record.name;
      if (typeof record.title === "string") return record.title;
      if (typeof record.label === "string") return record.label;
    }
    return null;
  };

  const categoryLabel = getDisplayValue(book.category);
  const languageLabel = getDisplayValue(book.language);
  const publisherLabel = getDisplayValue(book.publisher);

  // `condition` is optional on a copy, so these take `undefined` too — it lands
  // in `default` and renders an empty/gray badge.
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'available': return 'bg-green-100 text-green-800';
      case 'issued': return 'bg-blue-100 text-blue-800';
      case 'damaged': return 'bg-red-100 text-red-800';
      case 'lost': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getConditionColor = (condition?: string) => {
    switch (condition) {
      case 'excellent': return 'bg-green-100 text-green-800';
      case 'good': return 'bg-blue-100 text-blue-800';
      case 'fair': return 'bg-yellow-100 text-yellow-800';
      case 'poor': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex w-[calc(100%_-_2rem)] max-w-4xl max-h-[90dvh] flex-col overflow-hidden p-4 sm:p-6">
        <DialogHeader className="shrink-0 pr-6">
          <DialogTitle className="flex items-center gap-2">
            <Book className="h-5 w-5" />
            Book Details
          </DialogTitle>
          <DialogDescription className="sr-only">
            View publication information, book copies, and recent library activity.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain pr-2" tabIndex={0} role="region" aria-label="Book details">
          <div className="space-y-6 break-words [overflow-wrap:anywhere]">
            {/* Book Header */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col gap-6 sm:flex-row">
                  {/* Cover Image */}
                  <div className="flex-shrink-0">
                    {book.coverImage ? (
                      <img 
                        src={book.coverImage} 
                        alt={book.title}
                        className="w-32 h-40 object-cover rounded-lg border shadow-md"
                      />
                    ) : (
                      <div className="w-32 h-40 bg-gray-100 rounded-lg border shadow-md flex items-center justify-center">
                        <Book className="h-12 w-12 text-gray-400" />
                      </div>
                    )}
                  </div>

                  {/* Book Info */}
                  <div className="min-w-0 flex-1 space-y-3">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">{book.title}</h2>
                      <p className="text-lg text-gray-600">by {book.author}</p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {categoryLabel && (
                        <Badge variant="secondary" className="gap-1">
                          <Hash className="h-3 w-3" />
                          {categoryLabel}
                        </Badge>
                      )}
                      {languageLabel && (
                        <Badge variant="outline" className="gap-1">
                          <Globe className="h-3 w-3" />
                          {languageLabel}
                        </Badge>
                      )}
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-gray-500">Total Copies</p>
                        <p className="font-semibold text-lg">{book.totalCopies || 0}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Available</p>
                        <p className="font-semibold text-lg text-green-600">{book.availableCopies || 0}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Issued</p>
                        <p className="font-semibold text-lg text-blue-600">
                          {(book.totalCopies || 0) - (book.availableCopies || 0)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">Status</p>
                        <p className="font-semibold text-lg">
                          {book.availableCopies > 0 ? 'Available' : 'All Issued'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Publication Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Publication Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {book.isbn && (
                    <div className="flex items-center gap-2">
                      <Hash className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">ISBN</p>
                        <p className="font-medium">{book.isbn}</p>
                      </div>
                    </div>
                  )}
                  
                  {publisherLabel && (
                    <div className="flex items-center gap-2">
                      <Building className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">Publisher</p>
                        <p className="font-medium">{publisherLabel}</p>
                      </div>
                    </div>
                  )}
                  
                  {book.publishedYear && (
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">Published</p>
                        <p className="font-medium">
                          AD: {book.publishedYear}
                          {adYearToBsYear(book.publishedYear) !== null &&
                            ` | BS: ${adYearToBsYear(book.publishedYear)}`}
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {book.totalPages && (
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">Pages</p>
                        <p className="font-medium">{book.totalPages}</p>
                      </div>
                    </div>
                  )}
                </div>

                {book.description && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="font-medium mb-2">Description</h4>
                      <p className="text-gray-600 leading-relaxed">{book.description}</p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Copies Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Copy Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                {book.copies && book.copies.length > 0 ? (
                  <div className="space-y-3">
                    {book.copies.map((copy: BookCopy, index: number) => (
                      <div key={index} className="border rounded-lg p-4 bg-gray-50">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline">Copy #{index + 1}</Badge>
                            <Badge className={getStatusColor(copy.status)}>
                              {copy.status}
                            </Badge>
                            <Badge className={getConditionColor(copy.condition)} variant="outline">
                              {copy.condition}
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div className="flex items-center gap-2">
                            <Hash className="h-4 w-4 text-gray-500" />
                            <div>
                              <p className="text-gray-500">Barcode</p>
                              <p className="font-mono font-medium">{copy.barcode}</p>
                            </div>
                          </div>
                          
                          {copy.location && (
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-gray-500" />
                              <div>
                                <p className="text-gray-500">Location</p>
                                <p className="font-medium">{copy.location}</p>
                              </div>
                            </div>
                          )}
                          
                          {copy.addedAt && (
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-gray-500" />
                              <div>
                                <p className="text-gray-500">Acquisition Date</p>
                                <p className="font-medium">
                                  {acquisitionDayLabel(copy.addedAt)}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                        
                        {copy.notes && (
                          <div className="mt-3 pt-3 border-t">
                            <p className="text-sm text-gray-600">{copy.notes}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <BarChart3 className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>No copies available</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Transactions */}
            {book.recentTransactions && book.recentTransactions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {book.recentTransactions.slice(0, 5).map((transaction: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <User className="h-4 w-4 text-gray-500" />
                          <div>
                            <p className="font-medium">{transaction.user?.fullname}</p>
                            <p className="text-sm text-gray-500">
                              {transaction.status === 'issued' ? 'Borrowed' : 'Returned'} •
                              {new Date(transaction.issueDate || transaction.returnDate).toLocaleDateString()}
                              {bsSuffix(transaction.issueDate || transaction.returnDate)}
                            </p>
                          </div>
                        </div>
                        <Badge className={getStatusColor(transaction.status)}>
                          {transaction.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex shrink-0 flex-wrap justify-end gap-3 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button variant="outline" className="gap-2" onClick={onPrintLabels}>
            <Printer className="h-4 w-4" />
            Print Labels
          </Button>
          <Button className="gap-2" onClick={onEdit}>
            <Edit className="h-4 w-4" />
            Edit Book
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
