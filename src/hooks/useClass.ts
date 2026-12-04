import { useQuery } from "@tanstack/react-query";
import { classApi, ClassFilters } from "@/service/class/api";

interface ClassesResponse {
  classes: ClassResponse[];
  total: number;
  filters: ClassFilters;
}

export interface ClassResponse {
  _id: string;
  name: string;
  grade: string;
  academicYear: string;
  batchId?: string | { _id: string; name: string; academicYear?: string } | null;
  capacity: number;
  classTeacher?: {
    _id: string;
    fullname: string;
    email?: string;
  };
  parentClass?: string | { _id: string; name: string; grade?: string } | null;
  subjects: {
    _id: string;
    name: string;
    code: string;
  }[];
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UseClassesOptions {
  enabled?: boolean;
}

export const useClasses = (filters?: ClassFilters, options?: UseClassesOptions) => {
  return useQuery<ClassesResponse>({
    queryKey: ["classes", filters],
    queryFn: async () => {
      const response = await classApi.getAll(filters);

      return response as ClassesResponse;
    },
    enabled: options?.enabled ?? true,
    staleTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useClass = (id: string) => {
  return useQuery<ClassResponse>({
    queryKey: ["class", id],
    queryFn: async () => {
      const response = await classApi.getById(id);
      return (response as { class?: ClassResponse }).class || (response as ClassResponse);
    },
    enabled: !!id,
    staleTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
