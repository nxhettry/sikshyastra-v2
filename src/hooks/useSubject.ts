import { useQuery } from "@tanstack/react-query";
import { subjectApi, SubjectFilters } from "@/service/subject/api";

interface SubjectsResponse {
  subjects: SubjectResponse[];
  total: number;
  filters: SubjectFilters;
}

export interface SubjectResponse {
  _id: string;
  name: string;
  code: string;
  classId: string;
  category: string;
  description: string;
  credits: number;
  isCompulsory: boolean;
  grades: string[];
  totalHours: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UseSubjectsOptions {
  enabled?: boolean;
}

export const useSubjects = (filters?: SubjectFilters, options?: UseSubjectsOptions) => {
  return useQuery<SubjectsResponse>({
    queryKey: ["subjects", filters],
    queryFn: async () => {
      const response = await subjectApi.getAll(filters);
      return response as SubjectsResponse;
    },
    enabled: options?.enabled ?? true,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2
  });
};

export const useSubject = (id: string) => {
  return useQuery<SubjectResponse>({
    queryKey: ["subject", id],
    queryFn: async () => {
      const response = await subjectApi.getById(id);
      return (response as { subject?: SubjectResponse }).subject || response as SubjectResponse;
    },
    enabled: !!id,
    staleTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2
  });
};
