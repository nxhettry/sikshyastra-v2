import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  classNoteApi,
  ClassNoteFilters,
  CreateClassNoteInput,
  UpdateClassNoteInput,
} from "@/service/class-note/api";

const CLASS_NOTES_KEY = "classNotes";

export const useClassNotes = (filters?: ClassNoteFilters) =>
  useQuery({
    queryKey: [CLASS_NOTES_KEY, filters],
    queryFn: () => classNoteApi.list(filters),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  });

const useInvalidateNotes = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [CLASS_NOTES_KEY] });
};

export const useCreateClassNote = () => {
  const invalidate = useInvalidateNotes();
  return useMutation({
    mutationFn: (data: CreateClassNoteInput) => classNoteApi.create(data),
    onSuccess: () => {
      invalidate();
      toast.success("Notes shared with the class");
    },
    onError: (error: Error) => toast.error("Failed to share notes", { description: error.message }),
  });
};

export const useUpdateClassNote = () => {
  const invalidate = useInvalidateNotes();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateClassNoteInput }) =>
      classNoteApi.update(id, data),
    onSuccess: () => {
      invalidate();
      toast.success("Notes updated");
    },
    onError: (error: Error) => toast.error("Failed to update notes", { description: error.message }),
  });
};

export const useDeleteClassNote = () => {
  const invalidate = useInvalidateNotes();
  return useMutation({
    mutationFn: (id: string) => classNoteApi.delete(id),
    onSuccess: () => {
      invalidate();
      toast.success("Notes deleted");
    },
    onError: (error: Error) => toast.error("Failed to delete notes", { description: error.message }),
  });
};
