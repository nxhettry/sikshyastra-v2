"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Plus, Minus, Upload, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { generateFallbackBarcodes } from "@/lib/utils/barcode-generator";
import {
  adYearToBsYear,
  bsYearToAdYear,
  CalendarMode,
} from "@/lib/calendar-date";
import { DualDateInput } from "@/components/DualDateInput";
import { useCreateBook, useUpdateBook, BookCopy } from "@/hooks/library/useBooks";
import {
  useCategories,
  useCreateCategory,
} from "@/hooks/library/useCategories";
import { toast } from "sonner";

/** Today as an AD "YYYY-MM-DD" day, in UTC — the same expression the attendance
 *  marking views use, so a pre-filled acquisition date always matches the
 *  backend's own "no date supplied means today" default. */
const todayAdUtc = () => new Date().toISOString().split("T")[0];

const bookFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  author: z.string().min(1, "Author is required"),
  isbn: z.string().optional(),
  category: z.string().min(1, "Category is required"),
  description: z.string().optional(),
  publisher: z.string().optional(),
  publishedYear: z.number().min(1000).max(new Date().getFullYear()).optional(),
  totalPages: z.number().min(1).optional(),
  language: z.string().optional(),
  coverImage: z.string().optional(),
  quantity: z.number().min(1, "At least 1 copy is required"),
});

type BookFormData = z.infer<typeof bookFormSchema>;

interface BookFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book?: any;
  mode: "create" | "edit";
  onSuccess?: () => void;
}

export function BookFormDialog({
  open,
  onOpenChange,
  book,
  mode,
  onSuccess,
}: BookFormDialogProps) {
  const [copies, setCopies] = useState<BookCopy[]>([]);
  const [isGeneratingBarcodes, setIsGeneratingBarcodes] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  // Published Year is stored as an AD year only (LibraryBook.publishedYear is a
  // single Int column), so the BS/AD toggle is an entry-mode switch: the form
  // field always holds the AD year, and BS input is converted on the way in.
  // Same contract as DualDateInput, which always emits AD.
  const [yearMode, setYearMode] = useState<CalendarMode>("AD");
  // Buffer for the digits the user has actually typed in BS mode — the form
  // value holds the converted AD year, so the two can't be the same string.
  const [bsYearText, setBsYearText] = useState("");

  const getCategoryId = (value: unknown) => {
    if (typeof value === "string") {
      return value;
    }

    if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      if (typeof record._id === "string") {
        return record._id;
      }
      if (typeof record.id === "string") {
        return record.id;
      }
    }

    return "";
  };

  const createBook = useCreateBook();
  const updateBook = useUpdateBook();
  const { data: categories, isLoading: categoriesLoading } = useCategories(true, {
    enabled: open,
  });
  const createCategory = useCreateCategory();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm<BookFormData>({
    resolver: zodResolver(bookFormSchema),
    defaultValues: {
      quantity: 1,
      language: "English",
    },
  });

  const quantity = watch("quantity");
  const publishedYearValue = watch("publishedYear");
  const publishedYearBsLabel = adYearToBsYear(publishedYearValue);

  useEffect(() => {
    if (!open) return;

    setYearMode("AD");
    setBsYearText("");

    if (book && mode === "edit") {
      reset({
        title: book.title,
        author: book.author,
        isbn: book.isbn || "",
        category: getCategoryId(book.category),
        description: book.description || "",
        publisher: book.publisher || "",
        publishedYear: book.publishedYear,
        totalPages: book.totalPages,
        language: book.language || "English",
        coverImage: book.coverImage || "",
        quantity: book.totalCopies || 1,
      });
      setCopies(book.copies || []);
    } else {
      reset({
        quantity: 1,
        language: "English",
      });
      setCopies([]);
    }
  }, [book, mode, open, reset]);

  // Generate barcodes when quantity changes (for new books)
  useEffect(() => {
    if (!open) return;
    if (mode === "create" && quantity > 0) {
      generateBarcodes(quantity);
    }
  }, [quantity, mode, open]);

  const generateBarcodes = async (count: number) => {
    setIsGeneratingBarcodes(true);
    try {
      // Call API to generate barcodes
      const response = await fetch("/api/admin/library/barcodes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "generate",
          quantity: count,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate barcodes");
      }

      const { barcodes } = await response.json();
      const newCopies: BookCopy[] = barcodes.map((barcode: string) => ({
        barcode,
        status: "available",
        condition: "good",
        location: "Main Library",
        addedAt: todayAdUtc(),
      }));

      setCopies(newCopies);
    } catch (error) {
      console.error("Error generating barcodes:", error);
      toast.error(
        "Failed to generate barcodes from server, using fallback generation",
      );

      // Fallback to client-side generation
      const fallbackBarcodes = generateFallbackBarcodes(count);
      const newCopies: BookCopy[] = fallbackBarcodes.map((barcode) => ({
        barcode,
        status: "available",
        condition: "good",
        location: "Main Library",
        addedAt: todayAdUtc(),
      }));
      setCopies(newCopies);
    } finally {
      setIsGeneratingBarcodes(false);
    }
  };

  const addCopy = async () => {
    try {
      // Call API to generate a single barcode
      const response = await fetch("/api/admin/library/barcodes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "generateSingle",
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate barcode");
      }

      const { barcode } = await response.json();
      setCopies([
        ...copies,
        {
          barcode,
          status: "available",
          condition: "good",
          location: "Main Library",
          addedAt: todayAdUtc(),
        },
      ]);
      setValue("quantity", copies.length + 1);
    } catch (error) {
      console.error("Error generating barcode:", error);
      toast.error(
        "Failed to generate barcode from server, using fallback generation",
      );

      // Fallback to client-side generation
      const fallbackBarcodes = generateFallbackBarcodes(1);
      setCopies([
        ...copies,
        {
          barcode: fallbackBarcodes[0],
          status: "available",
          condition: "good",
          location: "Main Library",
          addedAt: todayAdUtc(),
        },
      ]);
      setValue("quantity", copies.length + 1);
    }
  };

  const removeCopy = (index: number) => {
    const newCopies = copies.filter((_, i) => i !== index);
    setCopies(newCopies);
    setValue("quantity", newCopies.length);
  };

  const updateCopy = (index: number, field: string, value: string) => {
    const newCopies = [...copies];
    newCopies[index] = { ...newCopies[index], [field]: value };
    setCopies(newCopies);
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error("Category name is required");
      return;
    }

    setIsCreatingCategory(true);
    try {
      const newCategory = await createCategory.mutateAsync({
        name: newCategoryName.trim(),
      });

      // Set the newly created category as selected
      setValue("category", newCategory._id);

      // Reset form
      setNewCategoryName("");
      setShowAddCategory(false);

      toast.success("Category created successfully");
    } catch (error) {
      console.error("Error creating category:", error);
      toast.error("Failed to create category");
    } finally {
      setIsCreatingCategory(false);
    }
  };

  // Tailwind classes applied to invalid inputs so the user sees red borders
  // and a red ring instead of just a small error message below.
  const errorRing =
    "border-red-500 ring-2 ring-red-200 focus-visible:ring-red-300 focus-visible:border-red-500";

  // Switching AD -> BS needs the current AD year rendered as BS; the reverse
  // needs nothing, because the stored form value is already AD either way.
  const handleYearModeChange = (next: CalendarMode) => {
    setYearMode(next);
    if (next === "BS") {
      const bsYear = adYearToBsYear(publishedYearValue);
      setBsYearText(bsYear === null ? "" : String(bsYear));
    }
  };

  const handleAdYearChange = (raw: string) => {
    const trimmed = raw.trim();
    const parsed = trimmed === "" ? NaN : Number(trimmed);
    setValue("publishedYear", Number.isNaN(parsed) ? undefined : parsed, {
      shouldValidate: true,
    });
  };

  const handleBsYearChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    setBsYearText(digits);

    // Only overwrite the form value once the year is complete and actually
    // convertible, so a half-typed "20" can't clobber a good AD year with
    // NaN/undefined and light up a spurious validation error.
    if (digits.length < 4) return;

    const adYear = bsYearToAdYear(Number(digits));
    setValue("publishedYear", adYear === null ? undefined : adYear, {
      shouldValidate: true,
    });
  };

  const clearPublishedYear = () => {
    setBsYearText("");
    setValue("publishedYear", undefined, { shouldValidate: true });
  };

  const onSubmit = async (data: BookFormData) => {
    try {
      const bookData = {
        ...data,
        copies,
      };

      if (mode === "create") {
        await createBook.mutateAsync(bookData);
        toast.success("Book created successfully!");
      } else {
        await updateBook.mutateAsync({ id: book._id, data: bookData });
        toast.success("Book updated successfully!");
      }

      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      console.error("Error saving book:", error);
      const data = error?.response?.data;
      const details = Array.isArray(data?.error)
        ? data.error
            .map((e: any) => (e?.field ? `${e.field}: ${e.message}` : e?.message))
            .filter(Boolean)
            .join("; ")
        : "";
      const message = data?.message || (typeof data?.error === "string" ? data.error : "");
      toast.error(
        details ? `${message || "Validation failed"} (${details})` : message || `Failed to ${mode} book`
      );
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available":
        return "bg-green-100 text-green-800";
      case "issued":
        return "bg-blue-100 text-blue-800";
      case "damaged":
        return "bg-red-100 text-red-800";
      case "lost":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex w-[calc(100%_-_2rem)] max-w-4xl max-h-[90dvh] flex-col overflow-hidden p-4 sm:p-6">
        <DialogHeader className="shrink-0 pr-6">
          <DialogTitle>
            {mode === "create" ? "Add New Book" : "Edit Book"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {mode === "create"
              ? "Enter publication information and copies to add a book to the library."
              : "Update publication information and copies for this library book."}
          </DialogDescription>
        </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col gap-4">
            <div className="min-h-0 min-w-0 flex-1 space-y-6 overflow-y-auto overscroll-contain pr-2" tabIndex={0} role="region" aria-label="Book form fields">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="title" className={errors.title ? "text-red-600" : undefined}>
                      Title *
                    </Label>
                    <Input
                      id="title"
                      {...register("title")}
                      placeholder="Enter book title"
                      aria-invalid={Boolean(errors.title)}
                      className={errors.title ? errorRing : undefined}
                    />
                    {errors.title && (
                      <p className="text-sm text-red-600">
                        {errors.title.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="author" className={errors.author ? "text-red-600" : undefined}>
                      Author *
                    </Label>
                    <Input
                      id="author"
                      {...register("author")}
                      placeholder="Enter author name"
                      aria-invalid={Boolean(errors.author)}
                      className={errors.author ? errorRing : undefined}
                    />
                    {errors.author && (
                      <p className="text-sm text-red-600">
                        {errors.author.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="isbn">ISBN</Label>
                    <Input
                      id="isbn"
                      {...register("isbn")}
                      placeholder="Enter ISBN number"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category" className={errors.category ? "text-red-600" : undefined}>
                      Category *
                    </Label>
                    <div className="space-y-2">
                      <Select
                        onValueChange={(value) => setValue("category", value, { shouldValidate: true })}
                        value={watch("category")}
                      >
                        <SelectTrigger
                          aria-invalid={Boolean(errors.category)}
                          className={errors.category ? errorRing : undefined}
                        >
                          <SelectValue
                            placeholder={
                              categoriesLoading
                                ? "Loading categories..."
                                : "Select category"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {categories?.map((category) => (
                            <SelectItem key={category._id} value={category._id}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      {!showAddCategory ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowAddCategory(true)}
                          className="w-full gap-2"
                        >
                          <Plus className="h-3 w-3" />
                          Add New Category
                        </Button>
                      ) : (
                        <div className="flex gap-2">
                          <Input
                            placeholder="Category name"
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleCreateCategory();
                              } else if (e.key === "Escape") {
                                setShowAddCategory(false);
                                setNewCategoryName("");
                              }
                            }}
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleCreateCategory}
                            disabled={
                              isCreatingCategory || !newCategoryName.trim()
                            }
                          >
                            {isCreatingCategory ? (
                              <>
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                              </>
                            ) : (
                              "Add"
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setShowAddCategory(false);
                              setNewCategoryName("");
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      )}
                    </div>
                    {errors.category && (
                      <p className="text-sm text-red-600">
                        {errors.category.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    {...register("description")}
                    placeholder="Enter book description"
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Publication Details */}
            <Card>
              <CardHeader>
                <CardTitle>Publication Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="publisher">Publisher</Label>
                    <Input
                      id="publisher"
                      {...register("publisher")}
                      placeholder="Enter publisher name"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="publishedYear" className={errors.publishedYear ? "text-red-600" : undefined}>
                        Published Year
                      </Label>
                      <div
                        role="group"
                        aria-label="Published year calendar"
                        className="inline-flex items-center rounded-lg border border-gray-200 dark:border-gray-700 p-0.5"
                      >
                        <Button
                          type="button"
                          size="sm"
                          variant={yearMode === "AD" ? "default" : "ghost"}
                          onClick={() => handleYearModeChange("AD")}
                          className="h-7 rounded-md px-3 text-xs"
                        >
                          AD
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={yearMode === "BS" ? "default" : "ghost"}
                          onClick={() => handleYearModeChange("BS")}
                          className="h-7 rounded-md px-3 text-xs"
                        >
                          BS
                        </Button>
                      </div>
                    </div>
                    <Input
                      id="publishedYear"
                      type="number"
                      value={
                        yearMode === "AD"
                          ? publishedYearValue ?? ""
                          : bsYearText
                      }
                      onChange={(event) =>
                        yearMode === "AD"
                          ? handleAdYearChange(event.target.value)
                          : handleBsYearChange(event.target.value)
                      }
                      placeholder={yearMode === "AD" ? "YYYY" : "YYYY (BS)"}
                      aria-invalid={Boolean(errors.publishedYear)}
                      className={errors.publishedYear ? errorRing : undefined}
                    />
                    {publishedYearValue !== undefined && publishedYearValue !== null && (
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          AD: {publishedYearValue}
                          {publishedYearBsLabel !== null && ` | BS: ${publishedYearBsLabel}`}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={clearPublishedYear}
                          className="h-6 px-2 text-xs"
                        >
                          Clear
                        </Button>
                      </div>
                    )}
                    {errors.publishedYear && (
                      <p className="text-sm text-red-600">
                        {errors.publishedYear.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="totalPages" className={errors.totalPages ? "text-red-600" : undefined}>
                      Total Pages
                    </Label>
                    <Input
                      id="totalPages"
                      type="number"
                      {...register("totalPages", {
                        setValueAs: (value) => value === "" ? undefined : Number(value),
                      })}
                      placeholder="Enter page count"
                      aria-invalid={Boolean(errors.totalPages)}
                      className={errors.totalPages ? errorRing : undefined}
                    />
                    {errors.totalPages && (
                      <p className="text-sm text-red-600">
                        {errors.totalPages.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select
                      defaultValue="English"
                      onValueChange={(value) => setValue("language", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="English">English</SelectItem>
                        <SelectItem value="Nepali">Nepali</SelectItem>
                        <SelectItem value="Hindi">Hindi</SelectItem>
                        <SelectItem value="Sanskrit">Sanskrit</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="coverImage">Cover Image URL</Label>
                    <Input
                      id="coverImage"
                      {...register("coverImage")}
                      placeholder="Enter image URL"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Copies Management */}
            <Card>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center justify-between gap-3">
                  <span>Copies Management</span>
                  <div className="flex items-center gap-2">
                    {mode === "create" && (
                      <div className="flex items-center gap-2">
                        <Label
                          htmlFor="quantity"
                          className={errors.quantity ? "text-red-600" : undefined}
                        >
                          Quantity:
                        </Label>
                        <Input
                          id="quantity"
                          type="number"
                          min="1"
                          {...register("quantity", { valueAsNumber: true })}
                          aria-invalid={Boolean(errors.quantity)}
                          className={`w-20 ${errors.quantity ? errorRing : ""}`}
                        />
                      </div>
                    )}
                    <Button
                      type="button"
                      onClick={addCopy}
                      size="sm"
                      variant="outline"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </CardTitle>
                {errors.quantity && (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      {errors.quantity.message}
                    </AlertDescription>
                  </Alert>
                )}
              </CardHeader>
              <CardContent>
                {isGeneratingBarcodes && (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted-foreground">
                      Generating barcodes...
                    </p>
                  </div>
                )}

                <div className="space-y-3">
                  {copies.map((copy, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <Badge className={getStatusColor(copy.status)}>
                          Copy #{index + 1}
                        </Badge>
                        {mode === "edit" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeCopy(index)}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div>
                          <Label className="text-xs">Barcode</Label>
                          <Input
                            value={copy.barcode}
                            onChange={(e) =>
                              updateCopy(index, "barcode", e.target.value)
                            }
                            className="mt-1"
                          />
                        </div>

                        <div>
                          <Label className="text-xs">Status</Label>
                          <Select
                            value={copy.status}
                            onValueChange={(value) =>
                              updateCopy(index, "status", value)
                            }
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="available">
                                Available
                              </SelectItem>
                              <SelectItem value="issued">Issued</SelectItem>
                              <SelectItem value="damaged">Damaged</SelectItem>
                              <SelectItem value="lost">Lost</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label className="text-xs">Condition</Label>
                          <Select
                            value={copy.condition}
                            onValueChange={(value) =>
                              updateCopy(index, "condition", value)
                            }
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="excellent">
                                Excellent
                              </SelectItem>
                              <SelectItem value="good">Good</SelectItem>
                              <SelectItem value="fair">Fair</SelectItem>
                              <SelectItem value="poor">Poor</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label className="text-xs">Location</Label>
                          <Input
                            value={copy.location ?? ""}
                            onChange={(e) =>
                              updateCopy(index, "location", e.target.value)
                            }
                            className="mt-1"
                            placeholder="Shelf location"
                          />
                        </div>
                      </div>

                      <div className="mt-3 max-w-xs">
                        <Label className="text-xs">Acquisition Date</Label>
                        {/* Own AD/BS toggle; the value is always AD. */}
                        <DualDateInput
                          value={copy.addedAt ?? ""}
                          allowClear={false}
                          className="mt-1"
                          onChange={(value) =>
                            updateCopy(index, "addedAt", value)
                          }
                        />
                      </div>
                    </div>
                  ))}

                  {copies.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>No copies added yet</p>
                      <p className="text-sm">
                        Add a quantity above or click the + button to create
                        copies
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            </div>
            {/* Form Actions */}
            <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  mode === "create"
                    ? createBook.isPending
                    : updateBook.isPending
                }
              >
                {(mode === "create"
                  ? createBook.isPending
                  : updateBook.isPending) && (
                  <div className="animate-spin rounded-full w-4 h-4 border-b-2 border-white mr-2"></div>
                )}
                {mode === "create" ? "Create Book" : "Update Book"}
              </Button>
            </div>
          </form>
      </DialogContent>
    </Dialog>
  );
}
