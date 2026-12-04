import { resolveViewerClassScope } from "../../lib/viewer-class-scope";
import {
  CreateClassNoteDto,
  ListClassNotesQueryDto,
  NoteAttachment,
  UpdateClassNoteDto,
} from "./class-note.dto";
import { ClassNoteRecord, classNoteRepository } from "./class-note.repo";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

export type Viewer = { userId: string; role: string; permissions?: string[] };

const createServiceError = (message: string, statusCode: number): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  return error;
};

// Same split as homework: these roles see and manage every teacher's notes;
// learners browse by class; everyone else is scoped to notes they shared.
const MANAGER_ROLES = new Set(["principal", "admin", "viceprincipal", "coordinator"]);
const LEARNER_ROLES = new Set(["student", "parent", "guardian"]);

const isManager = (viewer: Viewer) => MANAGER_ROLES.has(viewer.role.toLowerCase());
const isLearner = (viewer: Viewer) => LEARNER_ROLES.has(viewer.role.toLowerCase());

const parseAttachments = (value: unknown): NoteAttachment[] =>
  Array.isArray(value) ? (value as NoteAttachment[]) : [];

const toResponse = (note: ClassNoteRecord) => ({
  id: note.id,
  teacher: note.teacher ? { id: note.teacher.id, fullname: note.teacher.fullname } : null,
  classId: note.classId,
  classLabel: note.classLabel,
  sectionId: note.sectionId,
  sectionLabel: note.sectionLabel ?? "",
  subject: note.subject
    ? { id: note.subject.id, name: note.subject.name, code: note.subject.code }
    : null,
  title: note.title,
  description: note.description ?? "",
  attachments: parseAttachments(note.attachments),
  createdAt: note.createdAt,
  updatedAt: note.updatedAt,
});

class ClassNoteService {
  /** Class ids a learner may read, or null when the viewer isn't class-scoped. */
  private async learnerClassIds(viewer: Viewer): Promise<string[] | null> {
    if (!isLearner(viewer)) return null;
    const scope = await resolveViewerClassScope(viewer, []);
    return scope.all ? null : Array.from(scope.classIds);
  }

  async list(viewer: Viewer, query: ListClassNotesQueryDto) {
    const clauses: Record<string, unknown>[] = [];

    const learnerIds = await this.learnerClassIds(viewer);
    if (learnerIds) {
      if (learnerIds.length === 0) return { notes: [], total: 0 };
      clauses.push(
        { classId: { in: learnerIds } },
        { OR: [{ sectionId: null }, { sectionId: { in: learnerIds } }] }
      );
    } else if (!isManager(viewer)) {
      clauses.push({ teacherId: viewer.userId });
    } else if (query.teacherId) {
      clauses.push({ teacherId: query.teacherId });
    }

    if (query.classId) {
      clauses.push({ OR: [{ classId: query.classId }, { sectionId: query.classId }] });
    }
    if (query.subjectId) clauses.push({ subjectId: query.subjectId });

    const search = query.search?.trim();
    if (search) {
      clauses.push({
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      });
    }

    const notes = await classNoteRepository.findMany(clauses.length ? { AND: clauses } : {});
    return { notes: notes.map(toResponse), total: notes.length };
  }

  async getById(viewer: Viewer, id: string) {
    const note = await classNoteRepository.findById(id);
    if (!note) throw createServiceError("Note not found", 404);

    if (!(await this.canView(viewer, note))) {
      throw createServiceError("You do not have access to this note", 403);
    }
    return toResponse(note);
  }

  async create(viewer: Viewer, data: CreateClassNoteDto) {
    if (isLearner(viewer)) throw createServiceError("Only staff can share notes", 403);

    const created = await classNoteRepository.create({
      teacherId: viewer.userId,
      classId: data.classId,
      classLabel: data.classLabel,
      sectionId: data.sectionId || null,
      sectionLabel: data.sectionLabel || null,
      subjectId: data.subjectId,
      title: data.title,
      description: data.description || null,
      attachments: data.attachments,
    });
    return toResponse(created);
  }

  async update(viewer: Viewer, id: string, data: UpdateClassNoteDto) {
    await this.assertCanMutate(viewer, id);
    const updated = await classNoteRepository.updateById(id, {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined ? { description: data.description || null } : {}),
      ...(data.attachments !== undefined ? { attachments: data.attachments } : {}),
    });
    return toResponse(updated);
  }

  async delete(viewer: Viewer, id: string) {
    await this.assertCanMutate(viewer, id);
    await classNoteRepository.deleteById(id);
    return { id };
  }

  private async canView(viewer: Viewer, note: ClassNoteRecord) {
    if (isManager(viewer) || note.teacherId === viewer.userId) return true;

    const learnerIds = await this.learnerClassIds(viewer);
    if (!learnerIds) return false;
    const ids = new Set(learnerIds);
    return ids.has(note.classId) && (!note.sectionId || ids.has(note.sectionId));
  }

  private async assertCanMutate(viewer: Viewer, id: string) {
    const note = await classNoteRepository.findById(id);
    if (!note) throw createServiceError("Note not found", 404);
    if (!isManager(viewer) && note.teacherId !== viewer.userId) {
      throw createServiceError("You can only modify notes you shared", 403);
    }
  }
}

export const classNoteService = new ClassNoteService();
