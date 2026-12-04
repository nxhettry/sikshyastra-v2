import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

import type { SyllabusUnit as Unit } from "@/lib/syllabus";

export interface SyllabusResponse {
  _id: string;
  subjectId: string;
  classId: string;
  courseTitle: string;
  units: Unit[];
  academicYear?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface SyllabiResponse {
  syllabi: SyllabusResponse[];
  total: number;
}

export const useSyllabi = (subjectId?: string, classId?: string) => {
  return useQuery<SyllabiResponse>({
    queryKey: ["syllabi", subjectId, classId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (subjectId) params.append("subjectId", subjectId);
      if (classId) params.append("classId", classId);
      
      const queryString = params.toString();
      const url = queryString ? `/syllabus?${queryString}` : "/syllabus";
      
      const response = await apiClient.get(url);
      return response as SyllabiResponse;
    },
    enabled: !!subjectId || !!classId,
    staleTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
