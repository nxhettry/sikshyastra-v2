"use client";

import { memo } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { STEPS } from "./constants";

function StepBarInner({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-0">
      {STEPS.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <div key={label} className="flex min-w-0 flex-1 items-center">
            <div className="flex shrink-0 items-center gap-2">
              <div
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-all",
                  done && "border-indigo-600 bg-indigo-600 text-white",
                  active && "border-indigo-600 bg-white text-indigo-600",
                  !done && !active && "border-gray-200 bg-white text-gray-400",
                )}
              >
                {done ? <Check className="h-4 w-4" /> : index + 1}
              </div>
              <span
                className={cn(
                  "hidden text-xs font-medium sm:block",
                  active && "text-indigo-600",
                  done && "text-gray-600",
                  !done && !active && "text-gray-400",
                )}
              >
                {label}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <div
                className={cn(
                  "mx-2 h-0.5 flex-1 rounded",
                  done ? "bg-indigo-500" : "bg-gray-200",
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export const StepBar = memo(StepBarInner);
