import { useMemo } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { usePermission } from "@/hooks/usePermission";
import {
  accountingApi,
  type AdmissionFeeLine,
  type AdmissionScholarshipPreviewInput,
  type AwardScholarshipInput,
  type ScholarshipScheme,
  type ScholarshipSchemeInput,
  type StudentScholarship,
  type UpdateScholarshipDatesInput,
} from "@/service/accounting/api";

const SCHEMES_KEY = ["scholarship-schemes"] as const;
const studentKey = (studentId: string) =>
  ["accounting", "student-scholarships", studentId] as const;

export function useScholarshipSchemes(activeOnly = false) {
  return useQuery({
    queryKey: [...SCHEMES_KEY, activeOnly ? "active" : "all"],
    queryFn: async (): Promise<ScholarshipScheme[]> =>
      (await accountingApi.listScholarshipSchemes(activeOnly)).schemes,
    staleTime: 60_000,
  });
}

export function useSaveScholarshipScheme(schemeId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (form: ScholarshipSchemeInput) =>
      schemeId
        ? accountingApi.updateScholarshipScheme(schemeId, form)
        : accountingApi.createScholarshipScheme(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SCHEMES_KEY });
      // Student awards embed their scheme.
      qc.invalidateQueries({ queryKey: ["accounting", "student-scholarships"] });
      toast.success(schemeId ? "Scheme updated" : "Scheme created");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteScholarshipScheme() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (schemeId: string) => accountingApi.deleteScholarshipScheme(schemeId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SCHEMES_KEY });
      toast.success("Scheme deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useStudentScholarships(studentId: string, enabled = true) {
  return useQuery({
    queryKey: studentKey(studentId),
    queryFn: async (): Promise<StudentScholarship[]> =>
      (await accountingApi.listStudentScholarships(studentId)).scholarships,
    enabled: enabled && Boolean(studentId),
    staleTime: 60_000,
  });
}

/** Scholarship view / manage rights, matching the API's route guards. */
export function useScholarshipAccess() {
  const { hasAny, has } = usePermission();
  return useMemo(
    () => ({
      canView: hasAny(["accounting:scholarships:view", "accounting:scholarships:manage"]),
      canManage: has("accounting:scholarships:manage"),
    }),
    [hasAny, has],
  );
}

/** Debounce `input` at the call site; the request only fires when `enabled`. */
export function useScholarshipPreview(
  studentId: string,
  input: AwardScholarshipInput,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["accounting", "scholarship-preview", studentId, input],
    queryFn: async () => (await accountingApi.previewScholarship(studentId, input)).preview,
    enabled,
    staleTime: 15_000,
    retry: false,
  });
}

/**
 * Scholarship discounts the server will apply to a new admission. Debounce
 * `input` at the call site; the request only fires when `enabled`.
 */
export function useAdmissionScholarshipPreview(
  studentId: string | undefined,
  input: AdmissionScholarshipPreviewInput,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["accounting", "admission-scholarship-preview", studentId, input],
    queryFn: async (): Promise<AdmissionFeeLine[]> =>
      (await accountingApi.previewAdmissionScholarships(studentId!, input)).lines,
    enabled: enabled && Boolean(studentId),
    staleTime: 15_000,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** A scholarship change moves ledger, balances, invoices and summaries. */
const useInvalidateAccounting = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["accounting"] });
};

export function useAwardScholarship(studentId: string) {
  const invalidate = useInvalidateAccounting();
  return useMutation({
    mutationFn: (data: AwardScholarshipInput) =>
      accountingApi.awardScholarship(studentId, data),
    onSuccess: ({ scholarship }) => {
      invalidate();
      const applied = scholarship.retroactiveApplied ?? 0;
      toast.success(
        applied > 0
          ? `Scholarship awarded — Rs ${applied.toLocaleString()} credited to billed months`
          : "Scholarship awarded",
      );
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useRevokeScholarship(studentId: string) {
  const invalidate = useInvalidateAccounting();
  return useMutation({
    mutationFn: (v: { id: string; reason?: string; reverseBilledFrom?: string }) =>
      accountingApi.revokeScholarship(studentId, v.id, v.reason, v.reverseBilledFrom),
    onSuccess: () => {
      invalidate();
      toast.success("Scholarship revoked");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateScholarshipDates(studentId: string) {
  const invalidate = useInvalidateAccounting();
  return useMutation({
    mutationFn: (v: { id: string; data: UpdateScholarshipDatesInput }) =>
      accountingApi.updateScholarshipDates(studentId, v.id, v.data),
    onSuccess: () => {
      invalidate();
      toast.success("Scholarship dates updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
