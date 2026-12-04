"use client";

import { memo } from "react";
import { File, FileImage, FileText, Presentation, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { fileExtension, fileKind, formatFileSize, type FileKind } from "@/lib/file-kind";
import type { NoteAttachment } from "@/service/class-note/api";

const KIND_STYLE: Record<FileKind, { icon: typeof File; tone: string }> = {
  slides: { icon: Presentation, tone: "bg-orange-50 text-orange-600 dark:bg-orange-950 dark:text-orange-400" },
  document: { icon: FileText, tone: "bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400" },
  pdf: { icon: FileText, tone: "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400" },
  image: { icon: FileImage, tone: "bg-green-50 text-green-600 dark:bg-green-950 dark:text-green-400" },
  file: { icon: File, tone: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" },
};

interface NoteAttachmentListProps {
  attachments: NoteAttachment[];
  onRemove?: (url: string) => void;
  className?: string;
}

export const NoteAttachmentList = memo(function NoteAttachmentList({
  attachments,
  onRemove,
  className,
}: NoteAttachmentListProps) {
  if (attachments.length === 0) return null;

  return (
    <ul className={cn("space-y-2", className)}>
      {attachments.map((attachment) => {
        const { icon: Icon, tone } = KIND_STYLE[fileKind(attachment)];
        const meta = [fileExtension(attachment.name).toUpperCase(), formatFileSize(attachment.size)]
          .filter(Boolean)
          .join(" · ");

        return (
          <li
            key={attachment.url}
            className="flex items-center gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 px-3 py-2"
          >
            <div className={cn("h-9 w-9 shrink-0 rounded-lg flex items-center justify-center", tone)}>
              <Icon className="h-4 w-4" />
            </div>
            <a
              href={attachment.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 flex-1"
            >
              <p className="truncate text-sm font-medium text-blue-600 dark:text-blue-300 hover:underline">
                {attachment.name}
              </p>
              {meta && <p className="text-[11px] text-gray-500 dark:text-gray-400">{meta}</p>}
            </a>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(attachment.url)}
                aria-label={`Remove ${attachment.name}`}
                className="text-gray-400 hover:text-red-500"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
});
