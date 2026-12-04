import { useQuery, useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export interface LibraryUser {
  _id: string;
  fullname: string;
  email: string;
  phone: string;
  role: string;
  address?: string;
  activeBooks?: number;
  totalFines?: number;
  isActive: boolean;
  membershipDate?: Date;
}

export interface LibraryUserSummary {
  _id: string;
  fullname: string;
  email?: string;
  phone: string;
  rollNumber?: string;
  academicYear?: string;
  currentClass?: { _id: string; name: string; grade: string; batchId?: { _id: string; name: string } } | null;
  currentSection?: { _id: string; name: string } | null;
  activeBooks: number;
  unpaidFines: number;
}

export interface LibraryUsersPage {
  users: LibraryUserSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface LibraryHistoryTransaction {
  _id: string;
  copyBarcode: string;
  issueDate: string;
  dueDate: string;
  returnDate?: string;
  status: "issued" | "returned" | "overdue" | "lost";
  fineAmount: number;
  isFinePaid: boolean;
  finePaidDate?: string;
  remarks?: string;
  book: { _id: string; title: string; author: string; isbn?: string; coverImage?: string };
  issuedBy: { _id: string; fullname: string };
  receivedBy?: { _id: string; fullname: string };
}

export interface LibraryHistoryPage {
  transactions: LibraryHistoryTransaction[];
  total: number;
  page: number;
  limit: number;
}

export const useSearchUsers = (query: string, enabled: boolean = true) => {
  return useQuery<LibraryUser[]>({
    queryKey: ["library", "users", "search", query],
    queryFn: async () => {
      const response = await apiClient.get<LibraryUser[]>(`/admin/library/users/search?q=${encodeURIComponent(query)}`);
      return response;
    },
    enabled: enabled && query.length >= 2,
  });
};

export const useUserActiveBooks = (userId: string) => {
  return useQuery<{
    activeBooks: number;
    totalFines: number;
    transactions: any[];
  }>({
    queryKey: ["library", "users", userId, "active-books"],
    queryFn: async () => {
      const response = await apiClient.get<{ activeBooks: number; totalFines: number; transactions: any[] }>(`/admin/library/users/${userId}/active-books`);
      return response;
    },
    enabled: !!userId,
  });
};

export const useLibraryUsers = (
  search: string,
  page: number = 1,
  options?: { enabled?: boolean }
) => {
  return useQuery<LibraryUsersPage>({
    queryKey: ["library", "users", "list", search, page],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim().length >= 2) params.set("search", search.trim());
      const response = await apiClient.get<LibraryUsersPage>(`/admin/library/users?${params.toString()}`);
      return response;
    },
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
};

export const useUserLibraryHistory = (
  userId: string,
  status: string,
  page: number = 1,
  options?: { enabled?: boolean }
) => {
  return useQuery<LibraryHistoryPage>({
    queryKey: ["library", "users", userId, "history", status, page],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (status && status !== "all") params.set("status", status);
      const response = await apiClient.get<LibraryHistoryPage>(`/admin/library/users/${userId}/history?${params.toString()}`);
      return response;
    },
    enabled: (options?.enabled ?? true) && !!userId,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
};