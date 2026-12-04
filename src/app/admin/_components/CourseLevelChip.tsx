"use client";

import { useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useRenameCourseLevel, type CourseLevel } from "@/hooks/useCourses";
import { toast } from "sonner";

/**
 * A single class level ("Year 1", "Semester 3", ...) shown as a chip. When
 * management is allowed, clicking it opens an inline rename — renaming a
 * level only changes its display name, never its position or the students
 * enrolled in it.
 */
export function CourseLevelChip({
  courseId,
  level,
  canManage,
}: {
  courseId: string;
  level: CourseLevel;
  canManage: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(level.name);
  const renameMutation = useRenameCourseLevel();

  const startEdit = () => {
    if (!canManage) return;
    setValue(level.name);
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setValue(level.name);
  };

  const save = async () => {
    const trimmed = value.trim();
    if (!trimmed || trimmed === level.name) {
      setEditing(false);
      return;
    }
    try {
      await renameMutation.mutateAsync({ courseId, classId: level.id, name: trimmed });
      setEditing(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to rename level");
    }
  };

  if (editing) {
    return (
      <span className="inline-flex items-center gap-1">
        <Input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") cancelEdit();
          }}
          className="h-7 w-32 text-xs"
          disabled={renameMutation.isPending}
        />
        <button
          type="button"
          onClick={save}
          disabled={renameMutation.isPending}
          className="text-emerald-600 hover:text-emerald-700"
          aria-label="Save level name"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={cancelEdit}
          className="text-gray-400 hover:text-gray-600"
          aria-label="Cancel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </span>
    );
  }

  return (
    <Badge
      variant="outline"
      onClick={startEdit}
      className={canManage ? "cursor-pointer gap-1 hover:bg-gray-100 dark:hover:bg-gray-800" : "gap-1"}
      title={canManage ? "Click to rename" : undefined}
    >
      {level.name}
      {canManage && <Pencil className="h-2.5 w-2.5 opacity-50" />}
    </Badge>
  );
}
