"use client";

import { memo } from "react";
import { cn } from "@/lib/utils";

export interface ChipTabOption<T extends string> {
  value: T;
  label: string;
  badge?: number;
}

interface ChipTabsProps<T extends string> {
  options: ChipTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

function ChipTabsInner<T extends string>({ options, value, onChange, className }: ChipTabsProps<T>) {
  return (
    <div className={cn("flex gap-2 overflow-x-auto pb-1 -mx-6 px-6 scrollbar-none", className)}>
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "flex-shrink-0 h-9 px-4 rounded-full text-xs font-medium transition-colors flex items-center gap-1.5",
              isActive
                ? "bg-black dark:bg-white text-white dark:text-black"
                : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300"
            )}
          >
            {option.label}
            {option.badge != null && option.badge > 0 && (
              <span
                className={cn(
                  "min-w-4 h-4 px-1 rounded-full text-[10px] leading-4 text-center",
                  isActive ? "bg-white/20 dark:bg-black/10" : "bg-gray-100 dark:bg-gray-800"
                )}
              >
                {option.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const ChipTabs = memo(ChipTabsInner) as typeof ChipTabsInner;
