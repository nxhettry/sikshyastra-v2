"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  BookOpen,
  Plus,
  Search,
  FileText,
  Layers,
  ChevronRight,
  Edit,
  Trash2,
  Home,
  Loader2,
  Wand2,
  ChevronDown,
  CheckCircle2,
  GripVertical,
} from "lucide-react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api/client";
import { toast } from "sonner";
import { useClass } from "@/hooks/useClass";
import { useSubject } from "@/hooks/useSubject";
import { useSyllabi } from "@/hooks/useSyllabus";
import { useAuth } from "@/hooks/useAuth";

import { SyllabusOutline, SyllabusUnitEditor } from "@/components/SyllabusStructure";
import { parseSyllabusText, stripSyllabusHours, type SyllabusUnit as Unit } from "@/lib/syllabus";

const uid = () => Math.random().toString(36).slice(2, 9);

function SortableUnit({unit, unitIndex, onChange, onRemoveUnit}: {unit:Unit;unitIndex:number;onChange:(unit:Unit)=>void;onRemoveUnit:()=>void}) {
  const {attributes,listeners,setNodeRef,transform,transition,isDragging}=useSortable({id:unit.id});
  return <div ref={setNodeRef} style={{transform:CSS.Transform.toString(transform),transition,opacity:isDragging?0.4:1}}>
    <Card className="p-4 space-y-3"><div className="flex items-center gap-2"><button type="button" aria-label="Reorder unit" {...attributes} {...listeners} className="cursor-grab touch-none"><GripVertical className="h-4 w-4"/></button><span className="text-xs">{unit.section==="PRACTICAL"?"Practical area":"Unit"} {unitIndex+1}</span><Button type="button" variant="ghost" size="sm" onClick={onRemoveUnit}>Remove unit</Button></div>
    <SyllabusUnitEditor unit={unit} onChange={onChange}/></Card>
  </div>;
}

interface SyllabusData {
  _id: string;
  courseTitle: string;
  academicYear?: string;
  units: Unit[];
  createdAt: string;
}

interface SyllabusFormData {
  subjectId: string;
  classId: string;
  courseTitle: string;
  academicYear: string;
  units: Unit[];
}

export default function SyllabusPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();

  const classId = params.classId as string;
  const subjectId = params.subjectId as string;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingSyllabusId, setEditingSyllabusId] = useState<string | null>(
    null,
  );
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [syllabusToDelete, setSyllabusToDelete] = useState<SyllabusData | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [parserOpen, setParserOpen] = useState(false);
  const [parserText, setParserText] = useState("");
  const [parsedPreview, setParsedPreview] = useState<Unit[] | null>(null);

  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const findUnitForTopic = (topicId: string) =>
    formData.units.find((u) => u.topics.some((t) => t.id === topicId));

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveId(active.id as string);
  };

  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    const activeIdStr = active.id as string;
    const overId = over.id as string;

    const isActiveUnit = formData.units.some((u) => u.id === activeIdStr);
    if (isActiveUnit) return;

    const fromUnit = findUnitForTopic(activeIdStr);
    if (!fromUnit) return;

    const toUnit =
      formData.units.find((u) => u.id === overId) ??
      findUnitForTopic(overId);

    if (!toUnit || fromUnit.id === toUnit.id) return;

    setFormData((current) => {
      const topic = current.units
        .find((u) => u.id === fromUnit.id)!
        .topics.find((t) => t.id === activeIdStr)!;
      return {
        ...current,
        units: current.units.map((u) => {
          if (u.id === fromUnit.id) {
            return { ...u, topics: u.topics.filter((t) => t.id !== activeIdStr) };
          }
          if (u.id === toUnit.id) {
            const overIndex = u.topics.findIndex((t) => t.id === overId);
            const insertAt = overIndex === -1 ? u.topics.length : overIndex;
            const newTopics = [...u.topics];
            newTopics.splice(insertAt, 0, { ...topic, subunitId: undefined });
            return { ...u, topics: newTopics };
          }
          return u;
        }),
      };
    });
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (!over || active.id === over.id) return;

    const activeIdStr = active.id as string;
    const overId = over.id as string;

    const isActiveUnit = formData.units.some((u) => u.id === activeIdStr);
    if (isActiveUnit) {
      setFormData((current) => {
        const oldIndex = current.units.findIndex((u) => u.id === activeIdStr);
        const newIndex = current.units.findIndex((u) => u.id === overId);
        if (oldIndex === -1 || newIndex === -1) return current;
        return { ...current, units: arrayMove(current.units, oldIndex, newIndex) };
      });
      return;
    }

    const unit = findUnitForTopic(activeIdStr);
    if (!unit) return;
    const sameUnit = unit.topics.some((t) => t.id === overId);
    if (!sameUnit) return;

    setFormData((current) => ({
      ...current,
      units: current.units.map((u) => {
        if (u.id !== unit.id) return u;
        const oldIndex = u.topics.findIndex((t) => t.id === activeIdStr);
        const newIndex = u.topics.findIndex((t) => t.id === overId);
        return { ...u, topics: arrayMove(u.topics, oldIndex, newIndex) };
      }),
    }));
  };

  const { data: subjectData, isLoading: isLoadingSubject } =
    useSubject(subjectId);
  const { data: classData, isLoading: isLoadingClass } = useClass(classId);
  const {
    data: syllabusResponse,
    isLoading: isLoadingSyllabus,
    error: syllabusError,
    refetch: refetchSyllabus,
  } = useSyllabi(subjectId, classId);

  const permissionSet = useMemo(
    () => new Set(user?.permissions || []),
    [user?.permissions],
  );
  const isPrincipal = user?.role === "principal";
  const canManageSyllabi = isPrincipal || permissionSet.has("syllabi:manage");
  const canViewSyllabus =
    canManageSyllabi || isPrincipal || permissionSet.has("syllabus:view");

  const syllabusData = useMemo(
    () => (syllabusResponse?.syllabi || []) as SyllabusData[],
    [syllabusResponse?.syllabi],
  );

  const [formData, setFormData] = useState<SyllabusFormData>({
    subjectId,
    classId,
    courseTitle: "",
    academicYear: "",
    units: [],
  });

  useEffect(() => {
    if (!syllabusError) return;

    toast.error("Failed to load syllabus", {
      description:
        syllabusError instanceof Error
          ? syllabusError.message
          : "Please try again",
    });
  }, [syllabusError]);

  const filteredSyllabi = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return syllabusData;

    return syllabusData.filter((syllabus) => {
      const nestedText = (syllabus.units || [])
        .map((unit) => {
          const subunits = (unit.subunits || []).map(s => s.label).join(" ");
          const topics = (unit.topics || [])
            .map((topic) => topic.label)
            .join(" ");
          return `${unit.label} ${subunits} ${topics}`;
        })
        .join(" ");

      const haystack =
        `${syllabus.courseTitle} ${syllabus.academicYear || ""} ${nestedText}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [searchQuery, syllabusData]);

  const stats = useMemo(() => {
    const totalUnits = filteredSyllabi.reduce(
      (count, syllabus) => count + (syllabus.units?.length || 0),
      0,
    );
    const totalTopics = filteredSyllabi.reduce(
      (count, syllabus) =>
        count +
        (syllabus.units || []).reduce(
          (unitCount, unit) => unitCount + (unit.topics?.length || 0),
          0,
        ),
      0,
    );

    return {
      syllabi: filteredSyllabi.length,
      units: totalUnits,
      topics: totalTopics,
    };
  }, [filteredSyllabi]);

  const addUnit = () => {
    setFormData((current) => ({
      ...current,
      units: [
        ...current.units,
        {
          id: uid(),
          label: "",
          topics: [],
        },
      ],
    }));
  };

  const removeUnit = (unitIndex: number) => {
    setFormData((current) => ({
      ...current,
      units: current.units.filter((_, index) => index !== unitIndex),
    }));
  };

  const updateUnit = (unitIndex: number, label: string) => {
    setFormData((current) => {
      const updatedUnits = [...current.units];
      updatedUnits[unitIndex] = {
        ...updatedUnits[unitIndex],
        label,
      };
      return { ...current, units: updatedUnits };
    });
  };




  const resetForm = () => {
    setFormData({
      subjectId,
      classId,
      courseTitle: subjectData?.name || "",
      academicYear: classData?.academicYear || "",
      units: [],
    });
  };

  const mapSyllabusToFormData = (syllabus: SyllabusData): SyllabusFormData => {
    return {
      subjectId,
      classId,
      courseTitle: syllabus.courseTitle,
      academicYear: syllabus.academicYear || "",
      units: (syllabus.units || []).map((unit, unitIndex) => ({
        ...unit,
        id: unit.id || `unit_${unitIndex + 1}`,
        topics: (unit.topics || []).map((topic, topicIndex) => ({
          ...topic,
          id: topic.id || `u${unitIndex + 1}_t${topicIndex + 1}`,
        })),
      })),
    };
  };

  const openCreateDrawer = () => {
    setEditingSyllabusId(null);
    resetForm();
    setDrawerOpen(true);
  };

  const openEditDrawer = (syllabus: SyllabusData) => {
    setEditingSyllabusId(syllabus._id);
    setFormData(mapSyllabusToFormData(syllabus));
    setDrawerOpen(true);
  };

  const handleDrawerOpenChange = (open: boolean) => {
    setDrawerOpen(open);
    if (!open) {
      setEditingSyllabusId(null);
      resetForm();
    }
  };

  const handleDeleteRequest = (syllabus: SyllabusData) => {
    setSyllabusToDelete(syllabus);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteSyllabus = async () => {
    if (!syllabusToDelete || !canManageSyllabi) {
      return;
    }

    setIsDeleting(true);

    try {
      await apiClient.delete(`/syllabus/${syllabusToDelete._id}`);

      toast.success("Syllabus deleted successfully");

      if (editingSyllabusId === syllabusToDelete._id) {
        setEditingSyllabusId(null);
        setDrawerOpen(false);
        resetForm();
      }

      await refetchSyllabus();
    } catch (deleteError) {
      toast.error("Failed to delete syllabus", {
        description:
          deleteError instanceof Error
            ? deleteError.message
            : "An unexpected error occurred",
      });
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
      setSyllabusToDelete(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!canManageSyllabi) {
      toast.error("You do not have permission to manage syllabus");
      return;
    }

    const normalizedUnits = formData.units
      .map((unit) => ({
        ...unit,
        label: stripSyllabusHours(unit.label),
        subunits: unit.subunits?.map(s => ({...s,label:stripSyllabusHours(s.label)})),
        topics: (unit.topics || [])
          .map((topic) => ({ ...topic, label: topic.label.trim() }))
          .filter((topic) => topic.label.length > 0),
      }))
      .filter((unit) => unit.label.length > 0);

    const effectiveCourseTitle = (
      formData.courseTitle ||
      subjectData?.name ||
      ""
    ).trim();
    const effectiveAcademicYear = (
      formData.academicYear ||
      classData?.academicYear ||
      ""
    ).trim();

    if (!effectiveCourseTitle) {
      toast.error("Course title is required");
      return;
    }

    if (normalizedUnits.length === 0) {
      toast.error("Add at least one unit with a title");
      return;
    }

    if (normalizedUnits.some(u => u.subunits?.some(s => !s.label.trim()))) {
      toast.error("Every subunit needs a title");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        subjectId,
        classId,
        courseTitle: effectiveCourseTitle,
        academicYear: effectiveAcademicYear,
        units: normalizedUnits,
      };

      if (editingSyllabusId) {
        await apiClient.put(`/syllabus/${editingSyllabusId}`, payload);
      } else {
        await apiClient.post("/syllabus", payload);
      }

      toast.success(
        editingSyllabusId
          ? "Syllabus updated successfully"
          : "Syllabus saved successfully",
      );

      await refetchSyllabus();
      setDrawerOpen(false);
      setEditingSyllabusId(null);
      resetForm();
    } catch (submitError) {
      toast.error("Failed to save syllabus", {
        description:
          submitError instanceof Error
            ? submitError.message
            : "An unexpected error occurred",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-2 text-sm">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/admin?view=classes")}
            className="gap-2"
          >
            <Home className="h-4 w-4" />
            Classes
          </Button>
          <ChevronRight className="h-4 w-4 text-gray-400" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/admin/class/${classId}/subjects`)}
            className="gap-2"
          >
            <BookOpen className="h-4 w-4" />
            Subjects
          </Button>
          <ChevronRight className="h-4 w-4 text-gray-400" />
          <span className="text-gray-600 dark:text-gray-400">Syllabus</span>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <BookOpen className="h-6 w-6" />
              Syllabus Management
            </h2>
            {isLoadingSubject || isLoadingClass ? (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Loading information...
              </p>
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {subjectData?.name || "Subject"} · {classData?.name || "Class"}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!canManageSyllabi && (
              <Badge
                variant="outline"
                className="text-[11px] border-amber-200 text-amber-700 dark:border-amber-900 dark:text-amber-200"
              >
                Read Only
              </Badge>
            )}
            {canManageSyllabi && (
              <Button onClick={openCreateDrawer} className="gap-2">
                <Plus className="h-4 w-4" />
                Create Syllabus
              </Button>
            )}
          </div>
        </div>

        {!canViewSyllabus && (
          <Card className="p-8 dark:bg-gray-800 dark:border-gray-700">
            <p className="text-sm text-red-500">
              You do not have permission to view syllabus data.
            </p>
          </Card>
        )}

        {canViewSyllabus && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Card className="p-3 dark:bg-gray-800 dark:border-gray-700">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Syllabi
                </p>
                <p className="text-xl font-semibold text-gray-900 dark:text-white">
                  {stats.syllabi}
                </p>
              </Card>
              <Card className="p-3 dark:bg-gray-800 dark:border-gray-700">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Units
                </p>
                <p className="text-xl font-semibold text-gray-900 dark:text-white">
                  {stats.units}
                </p>
              </Card>
              <Card className="p-3 dark:bg-gray-800 dark:border-gray-700">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Topics
                </p>
                <p className="text-xl font-semibold text-gray-900 dark:text-white">
                  {stats.topics}
                </p>
              </Card>
            </div>

            <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by syllabus title, unit, or topic..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="pl-9"
                />
              </div>
            </Card>

            {isLoadingSyllabus ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : filteredSyllabi.length > 0 ? (
              <div className="grid gap-4">
                {filteredSyllabi.map((syllabus) => {
                  const unitCount = syllabus.units?.length || 0;
                  const topicCount = (syllabus.units || []).reduce(
                    (count, unit) => count + (unit.topics?.length || 0),
                    0,
                  );

                  return (
                    <Card
                      key={syllabus._id}
                      className="p-4 dark:bg-gray-800 dark:border-gray-700"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                              {syllabus.courseTitle}
                            </h3>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {syllabus.academicYear && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px]"
                                >
                                  {syllabus.academicYear}
                                </Badge>
                              )}
                              <Badge variant="outline" className="text-[10px]">
                                {unitCount} units
                              </Badge>
                              <Badge variant="outline" className="text-[10px]">
                                {topicCount} topics
                              </Badge>
                            </div>
                          </div>
                          {canManageSyllabi && (
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1.5"
                                onClick={() => openEditDrawer(syllabus)}
                              >
                                <Edit className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1.5 text-red-600 hover:text-red-700"
                                onClick={() => handleDeleteRequest(syllabus)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </Button>
                            </div>
                          )}
                        </div>

                        <SyllabusOutline units={syllabus.units || []} />
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="p-8 text-center dark:bg-gray-800 dark:border-gray-700">
                <div className="flex flex-col items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                    <FileText className="h-8 w-8 text-gray-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                      No syllabus found
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Create syllabus entries to map units and topics clearly.
                    </p>
                  </div>
                  {canManageSyllabi && (
                    <Button onClick={openCreateDrawer} className="gap-2">
                      <Plus className="h-4 w-4" />
                      Create First Syllabus
                    </Button>
                  )}
                </div>
              </Card>
            )}
          </>
        )}

        <Sheet open={drawerOpen} onOpenChange={handleDrawerOpenChange}>
          <SheetContent className="sm:max-w-2xl overflow-y-auto p-6">
            <SheetHeader>
              <SheetTitle>
                {editingSyllabusId ? "Edit Syllabus" : "Create New Syllabus"}
              </SheetTitle>
              <SheetDescription>
                {editingSyllabusId
                  ? `Update unit/topic structure for ${subjectData?.name || "this subject"}.`
                  : `Add unit/topic structure for ${subjectData?.name || "this subject"}.`}
              </SheetDescription>
            </SheetHeader>

            <form onSubmit={handleSubmit} className="space-y-6 mt-6">
              <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-3 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                <p className="font-medium text-gray-900 dark:text-gray-100">
                  Context
                </p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {subjectData?.name || "Subject"} ·{" "}
                  {classData?.name || "Class"}
                  {classData?.academicYear
                    ? ` · ${classData.academicYear}`
                    : ""}
                </p>
              </div>

              {/* ── Text parser ── */}
              <div className="border rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setParserOpen((o) => !o);
                    setParsedPreview(null);
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 bg-violet-50 dark:bg-violet-950/30 text-sm font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-950/50 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Wand2 className="h-4 w-4" />
                    Import from text
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${parserOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {parserOpen && (
                  <div className="p-4 space-y-3 border-t dark:border-gray-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Use [Theory] or [Practical], then Unit 1: Title, Subunit 1.1: Title, and bullet topics. Preview before applying.
                    </p>
                    <textarea
                      value={parserText}
                      onChange={(e) => {
                        setParserText(e.target.value);
                        setParsedPreview(null);
                      }}
                      placeholder={"1. Grammar Section\nThis section covers...\nTenses\nSubject-Verb Agreement\n\n2. Writing Section\nLetter Writing\nEssay Writing"}
                      rows={6}
                      className="w-full text-sm rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500 resize-y font-mono"
                    />

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="gap-2 border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300"
                        onClick={() => {
                          const result = parseSyllabusText(parserText);
                          setParsedPreview(result.length > 0 ? result : []);
                        }}
                        disabled={!parserText.trim()}
                      >
                        <Wand2 className="h-3.5 w-3.5" />
                        Parse
                      </Button>
                      {parserText && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-gray-500"
                          onClick={() => {
                            setParserText("");
                            setParsedPreview(null);
                          }}
                        >
                          Clear
                        </Button>
                      )}
                    </div>

                    {parsedPreview !== null && (
                      <div className="rounded-md border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/20 p-3 space-y-3">
                        {parsedPreview.length === 0 ? (
                          <p className="text-sm text-gray-500">No units detected. Try adjusting the text format.</p>
                        ) : (
                          <>
                            <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
                              Detected {parsedPreview.length} unit{parsedPreview.length !== 1 ? "s" : ""},{" "}
                              {parsedPreview.reduce((n, u) => n + u.topics.length, 0)} topics
                            </p>
                            <div className="space-y-1.5 max-h-48 overflow-y-auto">
                              {parsedPreview.map((unit, i) => (
                                <div key={i} className="text-xs">
                                  <p className="font-medium text-gray-800 dark:text-gray-200">
                                    {i + 1}. {unit.label}
                                  </p>
                                  {unit.topics.map((t, j) => (
                                    <p key={j} className="pl-4 text-gray-500 dark:text-gray-400 truncate">
                                      · {t.label}
                                    </p>
                                  ))}
                                </div>
                              ))}
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              className="gap-2 bg-violet-600 hover:bg-violet-700 text-white w-full"
                              onClick={() => {
                                setFormData((f) => ({ ...f, units: parsedPreview }));
                                setParserOpen(false);
                                setParsedPreview(null);
                                setParserText("");
                              }}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Apply to form — edit below
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="border-t pt-6">
                <div className="flex items-center justify-between mb-4">
                  <Label className="text-base font-semibold flex items-center gap-2">
                    <Layers className="h-4 w-4" />
                    Units & Topics
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addUnit}
                    className="gap-2"
                  >
                    <Plus className="h-3 w-3" />
                    Add Unit
                  </Button>
                </div>

                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={formData.units.map((u) => u.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-4">
                      {formData.units.map((unit, unitIndex) => (
                        <SortableUnit
                          key={unit.id}
                          unit={unit}
                          unitIndex={unitIndex}
                          onChange={(next) => setFormData(current => ({...current, units:current.units.map((u,i)=>i===unitIndex?next:u)}))}
                          onRemoveUnit={() => removeUnit(unitIndex)}
                        />
                      ))}
                    </div>
                  </SortableContext>

                  <DragOverlay>
                    {activeId
                      ? formData.units.some((u) => u.id === activeId)
                        ? (() => {
                            const unit = formData.units.find(
                              (u) => u.id === activeId,
                            );
                            return (
                              <Card className="p-4 bg-gray-50 dark:bg-gray-900 shadow-xl opacity-95">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                  {unit?.label || "Unit"}
                                </p>
                              </Card>
                            );
                          })()
                        : (() => {
                            const topic = formData.units
                              .flatMap((u) => u.topics)
                              .find((t) => t.id === activeId);
                            return topic ? (
                              <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-gray-800 rounded-md shadow-xl border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-gray-100">
                                <GripVertical className="h-3.5 w-3.5 text-gray-400" />
                                {topic.label || "Topic"}
                              </div>
                            ) : null;
                          })()
                      : null}
                  </DragOverlay>
                </DndContext>

                {formData.units.length === 0 && (
                  <div className="text-center py-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      No units added yet. Click Add Unit to start.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    handleDrawerOpenChange(false);
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={
                    !(formData.courseTitle || subjectData?.name) ||
                    formData.units.length === 0 ||
                    isSubmitting
                  }
                  className="flex-1"
                >
                  {isSubmitting
                    ? editingSyllabusId
                      ? "Updating..."
                      : "Saving..."
                    : editingSyllabusId
                      ? "Update Syllabus"
                      : "Save Syllabus"}
                </Button>
              </div>
            </form>
          </SheetContent>
        </Sheet>

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete syllabus</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete{" "}
                <span className="font-medium">
                  {syllabusToDelete?.courseTitle || "this syllabus"}
                </span>
                ? This action can be reversed only by recreating it.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDeleteSyllabus}
                className="bg-red-600 hover:bg-red-700"
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
