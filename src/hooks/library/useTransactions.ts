import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export interface LibraryTransaction {
  _id: string;
  user: {
    _id: string;
    fullname: string;
    email: string;
    phone: string;
    role: string;
  } | string;
  book: {
    _id: string;
    title: string;
    author: string;
    isbn?: string;
    coverImage?: string;
    category: { name: string };
  } | string;
  copyBarcode: string;
  issueDate: Date;
  dueDate: Date;
  returnDate?: Date;
  issuedBy?: {
    _id: string;
    fullname: string;
  } | string;
  receivedBy?: {
    _id: string;
    fullname: string;
  } | string;
  status: 'issued' | 'returned' | 'overdue' | 'lost';
  fineAmount: number;
  isFinePaid: boolean;
  finePaidDate?: Date;
  remarks?: string;
  issuerNotes?: string;
  returnNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IssueBooksData {
  userId: string;
  barcode: string;
  dueDate: Date;
  issuerNotes?: string;
}

export interface ReturnBookData {
  transactionId: string;
  outcome?: "returned" | "damaged" | "lost";
  fineAmount?: number;
  replacementCost?: number;
  billToStudentLedger?: boolean;
  returnNotes?: string;
  conditionNotes?: string;
}

export interface BookBarcodeResult {
  book: {
    _id: string;
    title: string;
    author: string;
    isbn?: string;
    coverImage?: string;
    category: { name: string };
  };
  copy: {
    barcode: string;
    status: string;
    shelfLocation?: string;
  };
}

interface UseTransactionsOptions {
  enabled?: boolean;
  refetchIntervalMs?: number;
}

export const useTransactions = (params?: {
  status?: string;
  userId?: string;
  search?: string;
  page?: number;
  limit?: number;
}, options?: UseTransactionsOptions) => {
  return useQuery<LibraryTransaction[]>({
    queryKey: ["library", "transactions", params],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params?.status) searchParams.append("status", params.status);
      if (params?.userId) searchParams.append("userId", params.userId);
      if (params?.search) searchParams.append("search", params.search);
      if (params?.page) searchParams.append("page", params.page.toString());
      if (params?.limit) searchParams.append("limit", params.limit.toString());
      
      const response = await apiClient.get<LibraryTransaction[]>(`/admin/library/transactions?${searchParams.toString()}`);
      return response;
    },
    enabled: options?.enabled ?? true,
    // Transactions are mutated through React Query mutations which already
    // invalidate this key on success, so we don't need aggressive polling.
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchInterval: options?.refetchIntervalMs,
  });
};

export const useTransaction = (id: string) => {
  return useQuery<LibraryTransaction>({
    queryKey: ["library", "transactions", id],
    queryFn: async () => {
      const response = await apiClient.get<LibraryTransaction>(`/admin/library/transactions/${id}`);
      return response;
    },
    enabled: !!id,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
};

export const useTransactionByBarcode = (barcode: string) => {
  // Barcode scanners type the whole code in one burst, but humans type one
  // char at a time. Wait for activity to settle before hitting the API so we
  // don't spam the server on every keystroke.
  const [debounced, setDebounced] = useState((barcode ?? "").trim());
  useEffect(() => {
    const trimmed = (barcode ?? "").trim();
    const timer = setTimeout(() => setDebounced(trimmed), 250);
    return () => clearTimeout(timer);
  }, [barcode]);

  return useQuery<LibraryTransaction>({
    queryKey: ["library", "transactions", "barcode", debounced],
    queryFn: async () => {
      const response = await apiClient.get<LibraryTransaction>(
        `/admin/library/transactions/barcode/${debounced}`
      );
      return response;
    },
    // Most library barcodes are LIB-YYYY-NNN (≥10 chars). 6 chars is a safe
    // lower bound — anything shorter is almost certainly mid-typing.
    enabled: debounced.length >= 6,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
};

export const useIssueBook = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: IssueBooksData) => {
      const response = await apiClient.post<LibraryTransaction>(
        "/admin/library/transactions",
        {
          action: "issue",
          ...data,
        },
      );
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library", "transactions"] });
      queryClient.invalidateQueries({ queryKey: ["library", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["library", "books"] });
    },
  });
};

export const useReturnBook = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: ReturnBookData) => {
      const response = await apiClient.post<LibraryTransaction>(
        "/admin/library/transactions",
        {
          action: "return",
          ...data,
        },
      );
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library", "transactions"] });
      queryClient.invalidateQueries({ queryKey: ["library", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["library", "books"] });
    },
  });
};

export const usePayFine = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ transactionId, amount }: { transactionId: string; amount: number }) => {
      const response = await apiClient.post<LibraryTransaction>(`/admin/library/transactions/${transactionId}/pay-fine`, { amount });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library", "transactions"] });
      queryClient.invalidateQueries({ queryKey: ["library", "stats"] });
    },
  });
};

export const useSearchBookByBarcode = () => {
  return useMutation({
    mutationFn: async (barcode: string) => {
      const response = await apiClient.get<BookBarcodeResult>(`/admin/library/books/barcode/${barcode}`);
      return response;
    },
  });
};