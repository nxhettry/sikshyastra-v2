import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  examApi,
  type AssignmentSuggestionsResponse,
  type ExamAssignmentsResponse,
  type ExamRoutinesResponse,
  type MyAssignmentsResponse,
} from "@/service/exam/api";
import type {
  UpsertExamResultsInput,
  AssignmentStatusInput,
  UpsertExamAssignmentsInput,
} from "@/service/exam/schema";

const examAssignmentsKey = (examId: string) => ["examAssignments", examId] as const;

/**
 * Every result-entry assignment owned by the logged-in teacher, with parent
 * exam + class/subject labels. Backed by GET /exam/assignments/mine.
 */
export const useMyExamAssignments = () => {
  return useQuery<MyAssignmentsResponse>({
    queryKey: ["myExamAssignments"],
    queryFn: async () => {
      const response = await examApi.listMyAssignments();
      return response as MyAssignmentsResponse;
    },
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};

export const useUpsertExamResults = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      examId,
      data,
    }: {
      examId: string;
      data: UpsertExamResultsInput;
    }) => examApi.upsertResults(examId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myExamAssignments"] });
    },
  });
};

export const useUpdateAssignmentStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      examId,
      assignmentId,
      data,
    }: {
      examId: string;
      assignmentId: string;
      data: AssignmentStatusInput;
    }) => examApi.updateAssignmentStatus(examId, assignmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myExamAssignments"] });
      toast.success("Submitted for review");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update status");
    },
  });
};

/** Finalized exam timetables the viewer may see (server-scoped for students/parents). */
export const useExamRoutines = (classSectionId?: string, enabled = true) => {
  return useQuery<ExamRoutinesResponse>({
    queryKey: ["examRoutines", classSectionId ?? "mine"],
    queryFn: () => examApi.listRoutines(classSectionId),
    enabled,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useExamAssignments = (examId: string) => {
  return useQuery<ExamAssignmentsResponse>({
    queryKey: examAssignmentsKey(examId),
    queryFn: () => examApi.listAssignments(examId),
    enabled: !!examId,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  });
};

export const useAssignmentSuggestions = (examId: string, enabled: boolean) => {
  return useQuery<AssignmentSuggestionsResponse>({
    queryKey: ["examAssignmentSuggestions", examId],
    queryFn: () => examApi.listAssignmentSuggestions(examId),
    enabled: enabled && !!examId,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useSendExamAssignments = (examId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpsertExamAssignmentsInput) => examApi.upsertAssignments(examId, data),
    onSuccess: (_, data) => {
      queryClient.invalidateQueries({ queryKey: examAssignmentsKey(examId) });
      const count = data.assignments.length;
      toast.success(`Marks entry sent for ${count} subject${count === 1 ? "" : "s"}`);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to send marks entry");
    },
  });
};

export const useReturnExamAssignment = (examId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (assignmentId: string) =>
      examApi.updateAssignmentStatus(examId, assignmentId, { status: "Draft" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: examAssignmentsKey(examId) });
      toast.success("Sent back to the teacher");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to send back");
    },
  });
};
