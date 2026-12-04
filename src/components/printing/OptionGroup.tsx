"use client";

import { memo } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Option<T extends string> = { value: T; label: string };

function OptionGroupInner<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex-1 rounded-md border px-3 py-2 text-sm transition-colors",
              value === option.value ? "border-primary bg-primary/5 font-medium" : "border-border hover:bg-muted",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Segmented single-choice picker used by the print/export dialogs (orientation, paper size). */
export const OptionGroup = memo(OptionGroupInner) as typeof OptionGroupInner;

export const ORIENTATION_OPTIONS = [
  { value: "landscape", label: "Landscape" },
  { value: "portrait", label: "Portrait" },
] as const satisfies readonly Option<"landscape" | "portrait">[];
