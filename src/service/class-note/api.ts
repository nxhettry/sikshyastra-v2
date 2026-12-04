import { apiClient } from "@/lib/api/client";

export interface NoteAttachment {
  url: string;
  name: string;
  size?: number;
  type?: string;
}

export interface ClassNote {
  id: string;
  teacher: { id: string; fullname: string } | null;
  classId: string;
  classLabel: string;
  sectionId: string | null;
  sectionLabel: string;
  subject: { id: string; name: string; code: string } | null;
  title: string;
  description: string;
  attachments: NoteAttachment[];
  createdAt: string;
  updatedAt: string;
}

export interface ClassNotesResponse {
  notes: ClassNote[];
  total: number;
}

export interface ClassNoteFilters {
  classId?: string;
  subjectId?: string;
  teacherId?: string;
  search?: string;
}

export interface CreateClassNoteInput {
  title: string;
  description?: string;
  classId: string;
  classLabel: string;
  sectionId?: string;
  sectionLabel?: string;
  subjectId: string;
  attachments: NoteAttachment[];
}

export type UpdateClassNoteInput = Partial<Pick<CreateClassNoteInput, "title" | "description" | "attachments">>;

const toQueryString = (filters?: ClassNoteFilters) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters ?? {})) {
    if (value) params.append(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
};

export const classNoteApi = {
  list: (filters?: ClassNoteFilters) =>
    apiClient.get<ClassNotesResponse>(`/class-notes${toQueryString(filters)}`),

  getById: (id: string) => apiClient.get<ClassNote>(`/class-notes/${id}`),

  create: (data: CreateClassNoteInput) => apiClient.post<ClassNote>("/class-notes", data),

  update: (id: string, data: UpdateClassNoteInput) =>
    apiClient.put<ClassNote>(`/class-notes/${id}`, data),

  delete: (id: string) => apiClient.delete(`/class-notes/${id}`),
};
