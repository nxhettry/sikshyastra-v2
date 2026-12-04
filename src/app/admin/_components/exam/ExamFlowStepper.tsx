"use client";

import { memo } from "react";
import { Check, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export type ExamFlowStep =
  | "schedule"
  | "finalize"
  | "marks"
  | "publish"
  | "done";

type StepConfig = {
  key: ExamFlowStep;
  label: string;
};

const STEP_CONFIG: StepConfig[] = [
  { key: "schedule", label: "Create Schedule" },
  { key: "finalize", label: "Finalize Schedule" },
  { key: "marks", label: "Marks Entry" },
  { key: "publish", label: "Publish & Report Cards" },
  { key: "done", label: "Done" },
];

type Props = {
  current: ExamFlowStep;
  unlocked: Record<ExamFlowStep, boolean>;
  completed: Record<ExamFlowStep, boolean>;
  onSelect: (step: ExamFlowStep) => void;
};

function ExamFlowStepperInner({
  current,
  unlocked,
  completed,
  onSelect,
}: Props) {
  return (
    <div className="flex items-center gap-0 overflow-x-auto pb-1">
      {STEP_CONFIG.map((step, index) => {
        const isActive = step.key === current;
        const isDone = completed[step.key];
        const isUnlocked = unlocked[step.key];
        const isLast = index === STEP_CONFIG.length - 1;

        return (
          <div key={step.key} className="flex min-w-0 flex-1 items-center">
            <button
              type="button"
              onClick={() => isUnlocked && onSelect(step.key)}
              disabled={!isUnlocked}
              className={cn(
                "flex shrink-0 items-center gap-2 transition-colors",
                isUnlocked && !isActive && "cursor-pointer",
                !isUnlocked && "cursor-not-allowed",
              )}
            >
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold transition-all",
                  isDone && "border-indigo-600 bg-indigo-600 text-white",
                  isActive &&
                    !isDone &&
                    "border-indigo-600 bg-white text-indigo-600 dark:bg-gray-900",
                  !isActive &&
                    !isDone &&
                    isUnlocked &&
                    "border-gray-300 bg-white text-gray-500 dark:border-gray-600 dark:bg-gray-800",
                  !isUnlocked &&
                    "border-gray-200 bg-gray-50 text-gray-300 dark:border-gray-700 dark:bg-gray-800",
                )}
              >
                {isDone ? (
                  <Check className="h-4 w-4" />
                ) : !isUnlocked ? (
                  <Lock className="h-3.5 w-3.5" />
                ) : (
                  index + 1
                )}
              </div>
              <span
                className={cn(
                  "hidden whitespace-nowrap text-xs font-medium md:block",
                  isActive && "text-indigo-600 dark:text-indigo-300",
                  isDone && "text-gray-700 dark:text-gray-300",
                  !isActive && !isDone && isUnlocked && "text-gray-500",
                  !isUnlocked && "text-gray-300 dark:text-gray-600",
                )}
              >
                {step.label}
              </span>
            </button>
            {!isLast && (
              <div
                className={cn(
                  "mx-3 h-0.5 flex-1 min-w-[16px] rounded transition-colors",
                  isDone ? "bg-indigo-500" : "bg-gray-200 dark:bg-gray-700",
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export const ExamFlowStepper = memo(ExamFlowStepperInner);
export { STEP_CONFIG };
