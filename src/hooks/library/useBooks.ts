import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export interface BookCopy {
  barcode: string;
  status: 'available' | 'issued' | 'damaged' | 'lost';
  condition?: 'excellent' | 'good' | 'fair' | 'poor';
  location?: string;
  shelfLocation?: string;
  /**
   * Acquisition date as an AD "YYYY-MM-DD" calendar day — the same wire format
   * the attendance screens use. The API sends a day string, so this must never
   * be turned into a `Date`: `new Date("2026-09-30")` is UTC midnight, and
   * rendering that in a negative-offset timezone shows the previous day.
   */
  addedAt?: string;
  notes?: string;
}

/** Shared by useCreateBook and useUpdateBook so the two can never drift. */
const sanitizeCopies = (value: unknown): BookCopy[] => {
  if (!Array.isArray(value)) return [];

  return value
    .filter((c: any) => c && typeof c.barcode === "string" && c.barcode.trim() !== "")
    .map((c: any) => {
      // `status` defaults here to match the backend's own
      // `libraryBookCopyStatusSchema.default("available")`, so a copy always
      // arrives with a concrete status rather than relying on the server.
      const copy: BookCopy = {
        barcode: String(c.barcode).trim(),
        status: c.status || "available",
      };
      if (c.condition) copy.condition = c.condition;
      if (c.location) copy.location = c.location;
      if (c.shelfLocation) copy.shelfLocation = c.shelfLocation;
      if (c.notes) copy.notes = c.notes;
      // Pass the day through as-is; the backend anchors it at UTC midnight.
      if (typeof c.addedAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.addedAt)) {
        copy.addedAt = c.addedAt;
      }
      return copy;
    });
};

export interface Book {
  _id: string;
  title: string;
  author: string;
  isbn?: string;
  category: {
    _id: string;
    name: string;
  } | string;
  description?: string;
  publisher?: string;
  publishedYear?: number;
  totalPages?: number;
  language?: string;
  coverImage?: string;
  copies: BookCopy[];
  totalCopies: number;
  availableCopies: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookFormData {
  title: string;
  author: string;
  isbn?: string;
  category: string;
  description?: string;
  publisher?: string;
  publishedYear?: number;
  totalPages?: number;
  language?: string;
  coverImage?: string;
  copies?: BookCopy[];
  quantity?: number;
}

export interface BooksResponse {
  books: Book[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export const useBooks = (
  search?: string,
  category?: string,
  params?: {
    page?: number;
    limit?: number;
  },
  options?: {
    enabled?: boolean; // normal auto-enabled behavior
    debounceMs?: number;
    onDemand?: boolean; // if true, the hook will not auto-fetch and caller must call `fetch()`
  }
) => {
  const debounceMs = options?.debounceMs ?? 1500;
  const normalizedSearch = (search ?? "").trim();
  const [debouncedSearch, setDebouncedSearch] = useState(normalizedSearch);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(normalizedSearch);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [normalizedSearch, debounceMs]);

  const isSearchSettled = debouncedSearch === normalizedSearch;

  const shouldAutoEnable = (options?.enabled ?? true) && isSearchSettled;
  const enabledFlag = options?.onDemand ? false : shouldAutoEnable;

  const query = useQuery<Book[]>({
    queryKey: [
      "library",
      "books",
      debouncedSearch,
      category ?? "",
      params?.page ?? 1,
      params?.limit ?? 10,
    ],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params?.page) searchParams.append("page", params.page.toString());
      if (params?.limit) searchParams.append("limit", params.limit.toString());
      if (debouncedSearch) searchParams.append("search", debouncedSearch);
      if (category) searchParams.append("category", category);

      const response = await apiClient.get<BooksResponse>(`/admin/library/books?${searchParams.toString()}`);
      return response.books;
    },
    enabled: enabledFlag,
    staleTime: 30 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  // expose an explicit fetch trigger when onDemand is used
  return Object.assign(query, {
    fetch: query.refetch,
  });
};

export const useBook = (id: string) => {
  return useQuery<Book>({
    queryKey: ["library", "books", id],
    queryFn: async () => {
      const response = await apiClient.get<Book>(`/admin/library/books/${id}`);
      return response;
    },
    enabled: !!id,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useCreateBook = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: BookFormData) => {
      // sanitize payload: remove empty strings and invalid numbers so server zod validation
      // treats absent optional fields as undefined
      const payload: any = { ...data };

      const stringFields = [
        "isbn",
        "description",
        "publisher",
        "language",
        "coverImage",
      ];

      for (const f of stringFields) {
        if (payload[f] === "" || payload[f] === null) {
          delete payload[f];
        }
      }

      // numeric fields: publishedYear, totalPages
      if (!Number.isFinite(payload.publishedYear)) {
        delete payload.publishedYear;
      }
      if (!Number.isFinite(payload.totalPages)) {
        delete payload.totalPages;
      }

      // copies: ensure barcodes are strings and drop empty copies
      if (Array.isArray(payload.copies)) {
        const sanitizedCopies = sanitizeCopies(payload.copies);

        if (sanitizedCopies.length > 0) {
          payload.copies = sanitizedCopies;
        } else {
          delete payload.copies;
        }
      }

      // quantity: ensure integer
      if (payload.quantity != null) {
        const q = Number(payload.quantity);
        if (!Number.isFinite(q) || q <= 0) delete payload.quantity;
        else payload.quantity = Math.floor(q);
      }

      const response = await apiClient.post<Book>("/admin/library/books", payload);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library", "books"] });
      queryClient.invalidateQueries({ queryKey: ["library", "stats"] });
    },
  });
};

export const useUpdateBook = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: BookFormData }) => {
      // reuse same sanitization as create
      const payload: any = { ...data };

      const stringFields = [
        "isbn",
        "description",
        "publisher",
        "language",
        "coverImage",
      ];

      for (const f of stringFields) {
        if (payload[f] === "" || payload[f] === null) {
          delete payload[f];
        }
      }

      if (!Number.isFinite(payload.publishedYear)) {
        delete payload.publishedYear;
      }
      if (!Number.isFinite(payload.totalPages)) {
        delete payload.totalPages;
      }

      if (Array.isArray(payload.copies)) {
        const sanitizedCopies = sanitizeCopies(payload.copies);

        if (sanitizedCopies.length > 0) {
          payload.copies = sanitizedCopies;
        } else {
          delete payload.copies;
        }
      }

      if (payload.quantity != null) {
        const q = Number(payload.quantity);
        if (!Number.isFinite(q) || q <= 0) delete payload.quantity;
        else payload.quantity = Math.floor(q);
      }

      const response = await apiClient.put<Book>(`/admin/library/books/${id}`, payload);
      return response;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["library", "books"] });
      queryClient.invalidateQueries({ queryKey: ["library", "books", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["library", "stats"] });
    },
  });
};

export const useDeleteBook = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/admin/library/books/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library", "books"] });
      queryClient.invalidateQueries({ queryKey: ["library", "stats"] });
    },
  });
};