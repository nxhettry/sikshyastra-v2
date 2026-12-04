"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DualDateInput } from "@/components/DualDateInput";
import { SearchSelect, type SearchSelectOption } from "@/components/SearchSelect";
import { useCreateClassTest } from "@/hooks/useClassTest";
import { formatClassLabel } from "@/lib/class-label";
import type { ClassTestClassOption, ClassTestSubjectOption } from "./types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classOptions: ClassTestClassOption[];
  subjects: ClassTestSubjectOption[];
  onCreated: (testId: string) => void;
};

export function CreateClassTestDialog({
  open,
  onOpenChange,
  classOptions,
  subjects,
  onCreated,
}: Props) {
  const [classOptionId, setClassOptionId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [title, setTitle] = useState("");
  const [testDate, setTestDate] = useState("");
  const [fullMarks, setFullMarks] = useState("100");
  const [passMarks, setPassMarks] = useState("");
  const [notes, setNotes] = useState("");

  const createClassTest = useCreateClassTest();

  useEffect(() => {
    if (open) return;
    setClassOptionId("");
    setSubjectId("");
    setTitle("");
    setTestDate("");
    setFullMarks("100");
    setPassMarks("");
    setNotes("");
  }, [open]);

  const classSelectOptions: SearchSelectOption[] = classOptions.map((o) => ({
    value: o.id,
    label: formatClassLabel(o.className, o.sectionName),
    hint: o.academicYear,
  }));

  const selectedClass = classOptions.find((o) => o.id === classOptionId);
  const subjectsForClass = selectedClass
    ? subjects.filter(
        (s) => s.classId === selectedClass.id || s.classId === selectedClass.parentClassId
      )
    : [];
  const subjectSelectOptions: SearchSelectOption[] = subjectsForClass.map((s) => ({
    value: s.id,
    label: s.name,
    chip: s.code,
  }));

  const handleSubmit = async () => {
    if (!selectedClass) {
      toast.error("Pick a class/section.");
      return;
    }
    if (!subjectId) {
      toast.error("Pick a subject.");
      return;
    }
    if (!title.trim()) {
      toast.error("Enter a title.");
      return;
    }
    if (!testDate) {
      toast.error("Pick a test date.");
      return;
    }
    const fullMarksNum = Number(fullMarks);
    if (!Number.isFinite(fullMarksNum) || fullMarksNum <= 0) {
      toast.error("Full marks must be a positive number.");
      return;
    }
    const passMarksNum = passMarks ? Number(passMarks) : undefined;
    if (passMarksNum !== undefined && (!Number.isFinite(passMarksNum) || passMarksNum > fullMarksNum)) {
      toast.error("Pass marks cannot exceed full marks.");
      return;
    }

    try {
      const created = await createClassTest.mutateAsync({
        classId: selectedClass.parentClassId ?? selectedClass.id,
        sectionId: selectedClass.parentClassId ? selectedClass.id : undefined,
        subjectId,
        academicYear: selectedClass.academicYear,
        title: title.trim(),
        testDate,
        fullMarks: fullMarksNum,
        passMarks: passMarksNum,
        notes: notes.trim() || undefined,
      });
      toast.success("Class test created");
      onOpenChange(false);
      onCreated(created.id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create class test");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New Class Test</DialogTitle>
          <DialogDescription>
            A lightweight test — no finalize or approval steps. Enter marks and publish when ready.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Class / Section</Label>
            <SearchSelect
              value={classOptionId}
              onChange={setClassOptionId}
              options={classSelectOptions}
              placeholder="Search class or section…"
              emptyLabel="No classes found"
            />
          </div>

          <div className="space-y-2">
            <Label>Subject</Label>
            <SearchSelect
              value={subjectId}
              onChange={setSubjectId}
              options={subjectSelectOptions}
              placeholder={selectedClass ? "Search subject…" : "Pick a class first"}
              emptyLabel="No subjects for this class"
              disabled={!selectedClass}
            />
          </div>

          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Unit Test 1"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1 space-y-2">
              <Label>Test date</Label>
              <DualDateInput value={testDate} onChange={setTestDate} />
            </div>
            <div className="space-y-2">
              <Label>Full marks</Label>
              <Input
                type="number"
                min={1}
                value={fullMarks}
                onChange={(e) => setFullMarks(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Pass marks (optional)</Label>
              <Input
                type="number"
                min={0}
                value={passMarks}
                onChange={(e) => setPassMarks(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Notes (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Syllabus covered, instructions, etc."
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={createClassTest.isPending}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={createClassTest.isPending}>
            {createClassTest.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
