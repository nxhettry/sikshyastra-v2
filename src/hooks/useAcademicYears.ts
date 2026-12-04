import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AcademicYearFiltersInput,
  AcademicYearCreationInput,
} from "@/service/academic-year/schema";

type ApiFieldError = {
  field?: string;
  message: string;
};

type DetailedError = Error & {
  details?: ApiFieldError[];
};

const fetchAcademicYears = async (filters?: AcademicYearFiltersInput) => {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== "all")
    params.append("status", filters.status);
  if (filters?.search) params.append("search", filters.search);
  if (filters?.admissionOpen) params.append("admissionOpen", "true");
  if (filters?.isDefault) params.append("isDefault", "true");

  const response = await fetch(`/api/academic-year?${params.toString()}`);
  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(errorBody?.message || "Failed to fetch academic years");
  }
  return response.json();
};

const createAcademicYear = async (data: AcademicYearCreationInput) => {
  const response = await fetch("/api/academic-year", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const error = new Error(
      errorBody?.message || "Failed to create academic year",
    ) as DetailedError;
    error.details = Array.isArray(errorBody?.error)
      ? errorBody.error
      : undefined;
    throw error;
  }
  return response.json();
};

interface UseAcademicYearsOptions {
  enabled?: boolean;
}

export function useAcademicYears(
  filters?: AcademicYearFiltersInput,
  options?: UseAcademicYearsOptions,
) {
  return useQuery({
    queryKey: ["academic-years", filters],
    queryFn: () => fetchAcademicYears(filters),
    enabled: options?.enabled ?? true,
    staleTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

export function useCreateAcademicYear() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAcademicYear,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["academic-years"] });
    },
  });
}

const updateAcademicYear = async (id: string, data: any) => {
  const res = await fetch(`/api/academic-year/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || "Failed to update academic year");
  }
  return res.json();
};

const deleteAcademicYear = async (id: string) => {
  const res = await fetch(`/api/academic-year/${id}`, { method: "DELETE" });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || "Failed to delete academic year");
  }
  return res.json();
};

export function useUpdateAcademicYear() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => updateAcademicYear(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["academic-years"] }),
  });
}

export function useDeleteAcademicYear() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAcademicYear(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["academic-years"] }),
  });
}
