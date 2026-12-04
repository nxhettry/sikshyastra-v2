"use client";

import { memo, type ReactNode } from "react";
import { X } from "lucide-react";

/** The right-hand panel used by the student fee actions. */
export const SideSheet = memo(function SideSheet({
  title,
  onClose,
  footer,
  children,
}: {
  title: string;
  onClose: () => void;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/30" onClick={onClose} />
      <div className="w-96 bg-white shadow-2xl flex flex-col">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <p className="font-semibold text-sm">{title}</p>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">{children}</div>
        <div className="p-4 border-t">{footer}</div>
      </div>
    </div>
  );
});
