"use client";

import { useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CourseLevel } from "../../api";
import { useRenamePlatformCourseLevel } from "./hooks";

/** Platform-admin twin of admin/_components/CourseLevelChip.tsx — same inline-rename behavior, wired to the platform passthrough API instead. */
export function CourseLevelChip({
  schoolId,
  courseId,
  level,
}: {
  schoolId: string;
  courseId: string;
  level: CourseLevel;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(level.name);
  const renameMutation = useRenamePlatformCourseLevel(schoolId);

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
        <button type="button" onClick={save} disabled={renameMutation.isPending} className="text-emerald-600 hover:text-emerald-700" aria-label="Save level name">
          <Check className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={cancelEdit} className="text-gray-400 hover:text-gray-600" aria-label="Cancel">
          <X className="h-3.5 w-3.5" />
        </button>
      </span>
    );
  }

  return (
    <Badge
      variant="outline"
      onClick={() => {
        setValue(level.name);
        setEditing(true);
      }}
      className="cursor-pointer gap-1 hover:bg-gray-100 dark:hover:bg-gray-800"
      title="Click to rename"
    >
      {level.name}
      <Pencil className="h-2.5 w-2.5 opacity-50" />
    </Badge>
  );
}
