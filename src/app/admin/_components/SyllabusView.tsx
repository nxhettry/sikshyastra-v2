"use client";

import { useState } from "react";
import {
  BookOpen,
  Plus,
  Search,
  FileText,
  Layers,
  ChevronRight,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSubjects } from "@/hooks/useSubject";
import { useEffect } from "react";
import { apiClient } from "@/lib/api/client";
import { toast } from "sonner";

interface Topic {
  id: string;
  label: string;
}

interface Unit {
  id: string;
  label: string;
  topics: Topic[];
}

interface SyllabusFormData {
  subjectId: string;
  courseTitle: string;
  academicYear: string;
  units: Unit[];
}

interface SubjectProp {
  _id: string;
  name: string;
  classId: string;
}

interface SyllabusViewProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  subject?: SubjectProp;
}

export default function SyllabusView({
  open,
  onOpenChange,
  subject,
}: SyllabusViewProps = {}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<SyllabusFormData>({
    subjectId: "",
    courseTitle: "",
    academicYear: "",
    units: [],
  });

  const { data: subjectsData } = useSubjects({ isActive: true });
  const subjects = subjectsData?.subjects || [];

  useEffect(() => {
    if (open !== undefined) {
      setDrawerOpen(open);
    }
  }, [open]);

  useEffect(() => {
    if (subject) {
      setFormData((prev) => ({
        ...prev,
        subjectId: subject._id,
        courseTitle: subject.name,
      }));
    }
  }, [subject]);

  const handleDrawerChange = (isOpen: boolean) => {
    setDrawerOpen(isOpen);
    if (onOpenChange) {
      onOpenChange(isOpen);
    }
  };

  const addUnit = () => {
    const newUnit: Unit = {
      id: `unit_${formData.units.length + 1}`,
      label: "",
      topics: [],
    };
    setFormData({
      ...formData,
      units: [...formData.units, newUnit],
    });
  };

  const removeUnit = (unitIndex: number) => {
    setFormData({
      ...formData,
      units: formData.units.filter((_, index) => index !== unitIndex),
    });
  };

  const updateUnit = (unitIndex: number, label: string) => {
    const updatedUnits = [...formData.units];
    updatedUnits[unitIndex].label = label;
    setFormData({ ...formData, units: updatedUnits });
  };

  const addTopic = (unitIndex: number) => {
    const updatedUnits = [...formData.units];
    const newTopic: Topic = {
      id: `u${unitIndex + 1}_t${updatedUnits[unitIndex].topics.length + 1}`,
      label: "",
    };
    updatedUnits[unitIndex].topics.push(newTopic);
    setFormData({ ...formData, units: updatedUnits });
  };

  const removeTopic = (unitIndex: number, topicIndex: number) => {
    const updatedUnits = [...formData.units];
    updatedUnits[unitIndex].topics = updatedUnits[unitIndex].topics.filter(
      (_, index) => index !== topicIndex
    );
    setFormData({ ...formData, units: updatedUnits });
  };

  const updateTopic = (
    unitIndex: number,
    topicIndex: number,
    label: string
  ) => {
    const updatedUnits = [...formData.units];
    updatedUnits[unitIndex].topics[topicIndex].label = label;
    setFormData({ ...formData, units: updatedUnits });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Get classId from the selected subject or from the subject prop
      let classId: string;

      if (subject) {
        // If opened from a specific subject context
        classId = subject.classId;
      } else {
        // Find the selected subject to get its classId
        const selectedSubject = subjects.find(
          (s) => s._id === formData.subjectId
        );
        if (!selectedSubject?.classId) {
          toast.error("Unable to find class for the selected subject");
          setIsSubmitting(false);
          return;
        }
        classId = selectedSubject.classId;
      }

      await apiClient.post("/syllabus", {
        subjectId: formData.subjectId,
        classId: classId,
        courseTitle: formData.courseTitle,
        academicYear: formData.academicYear,
        units: formData.units,
      });

      toast.success("Syllabus created/updated successfully!");
      setDrawerOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error creating syllabus:", error);
      toast.error(error instanceof Error ? error.message : "Failed to create syllabus");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      subjectId: "",
      courseTitle: "",
      academicYear: "",
      units: [],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-6 w-6" />
            Syllabus Management
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Create and manage course syllabi for subjects
          </p>
        </div>
        <Button onClick={() => handleDrawerChange(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Syllabus
        </Button>
      </div>

      {!subject && (
        <>
          <Card className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search syllabi by subject or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </Card>

          <div className="grid gap-4">
            <Card className="p-8 text-center">
              <div className="flex flex-col items-center gap-4">
                <div className="h-16 w-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                  <FileText className="h-8 w-8 text-gray-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                    No syllabi created yet
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Start by creating your first syllabus for a subject
                  </p>
                </div>
                <Button
                  onClick={() => handleDrawerChange(true)}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Create First Syllabus
                </Button>
              </div>
            </Card>
          </div>
        </>
      )}

      <Sheet open={drawerOpen} onOpenChange={handleDrawerChange}>
        <SheetContent className="sm:max-w-2xl overflow-y-auto p-6">
          <SheetHeader>
            <SheetTitle>Create New Syllabus</SheetTitle>
            <SheetDescription>
              Define the course structure with units and topics
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="space-y-6 mt-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="subject">Subject *</Label>
                <Select
                  value={formData.subjectId}
                  onValueChange={(value) =>
                    setFormData({ ...formData, subjectId: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((subject) => (
                      <SelectItem key={subject._id} value={subject._id}>
                        {subject.name} ({subject.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="courseTitle">Course Title *</Label>
                <Input
                  id="courseTitle"
                  value={formData.courseTitle}
                  onChange={(e) =>
                    setFormData({ ...formData, courseTitle: e.target.value })
                  }
                  placeholder="e.g., Anatomy & Physiology"
                  required
                />
              </div>

              <div>
                <Label htmlFor="academicYear">Academic Year</Label>
                <Input
                  id="academicYear"
                  value={formData.academicYear}
                  onChange={(e) =>
                    setFormData({ ...formData, academicYear: e.target.value })
                  }
                  placeholder="e.g., 2025"
                />
              </div>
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

              <div className="space-y-4">
                {formData.units.map((unit, unitIndex) => (
                  <Card
                    key={unit.id}
                    className="p-4 bg-gray-50 dark:bg-gray-900"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-2">
                        <div className="flex-1">
                          <Label className="text-xs text-gray-600 dark:text-gray-400">
                            Unit {unitIndex + 1}
                          </Label>
                          <Textarea
                            value={unit.label}
                            onChange={(e) =>
                              updateUnit(unitIndex, e.target.value)
                            }
                            placeholder="e.g., Unit 1: Introduction (10 hrs)"
                            className="mt-1"
                            rows={2}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeUnit(unitIndex)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="pl-4 border-l-2 border-gray-200 dark:border-gray-700 space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs text-gray-600 dark:text-gray-400">
                            Topics
                          </Label>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => addTopic(unitIndex)}
                            className="h-7 gap-1 text-xs"
                          >
                            <Plus className="h-3 w-3" />
                            Add Topic
                          </Button>
                        </div>

                        {unit.topics.map((topic, topicIndex) => (
                          <div
                            key={topic.id}
                            className="flex items-start gap-2"
                          >
                            <ChevronRight className="h-4 w-4 text-gray-400 mt-2 shrink-0" />
                            <Input
                              value={topic.label}
                              onChange={(e) =>
                                updateTopic(
                                  unitIndex,
                                  topicIndex,
                                  e.target.value
                                )
                              }
                              placeholder="Topic description"
                              className="text-sm"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeTopic(unitIndex, topicIndex)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}

                        {unit.topics.length === 0 && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 italic pl-6">
                            No topics added yet
                          </p>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}

                {formData.units.length === 0 && (
                  <div className="text-center py-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      No units added yet. Click &quot;Add Unit&quot; to get started.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  resetForm();
                  setDrawerOpen(false);
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  !formData.subjectId ||
                  !formData.courseTitle ||
                  formData.units.length === 0 ||
                  isSubmitting
                }
                className="flex-1"
              >
                {isSubmitting ? "Saving..." : "Create Syllabus"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
