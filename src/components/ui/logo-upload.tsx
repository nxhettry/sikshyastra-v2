"use client";

import { useCallback, useRef, useState } from "react";
import { ImageIcon, Loader2, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isCloudinaryConfigured, useCloudinaryUpload } from "@/hooks/useCloudinaryUpload";

const MAX_SIZE_MB = 2;
const ACCEPT = ".jpg,.jpeg,.png,.webp,.svg";

interface LogoUploadProps {
  value?: string;
  onChange: (url: string) => void;
  // Cloudinary folder — pass the current school's slug so uploads land under
  // that tenant's own namespace (same convention as FileUpload).
  folder?: string;
  disabled?: boolean;
  className?: string;
}

/** Drop-or-click logo picker with a contained preview (logos must never be cropped). */
export function LogoUpload({ value, onChange, folder, disabled, className }: LogoUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const { upload, isUploading, progress } = useCloudinaryUpload();
  const isBlocked = disabled || isUploading || !isCloudinaryConfigured;

  const uploadFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        toast.error("Please choose an image file");
        return;
      }
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        toast.error("Logo is too large", { description: `Maximum size is ${MAX_SIZE_MB}MB` });
        return;
      }
      try {
        const result = await upload(file, { folder });
        onChange(result.url);
      } catch (error) {
        console.error("Logo upload error:", error);
        toast.error("Failed to upload logo", {
          description: "Please check your internet connection and try again.",
        });
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [folder, onChange, upload]
  );

  const openPicker = useCallback(() => {
    if (!isBlocked) fileInputRef.current?.click();
  }, [isBlocked]);

  const handleSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) void uploadFile(file);
    },
    [uploadFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file && !isBlocked) void uploadFile(file);
    },
    [isBlocked, uploadFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setIsDragging(false), []);

  const handleRemove = useCallback(() => onChange(""), [onChange]);

  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-center", className)}>
      <div
        role="button"
        tabIndex={isBlocked ? -1 : 0}
        aria-label={value ? "Replace school logo" : "Upload school logo"}
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPicker();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative flex h-32 w-32 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed bg-gray-50 transition dark:bg-gray-800/50",
          isDragging
            ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
            : "border-gray-200 hover:border-blue-400 dark:border-gray-700",
          (disabled || !isCloudinaryConfigured) && "pointer-events-none opacity-60"
        )}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="School logo" className="h-full w-full object-contain p-2" />
        ) : (
          <ImageIcon className="size-10 text-gray-300" />
        )}

        {isUploading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-white/80 dark:bg-gray-900/80">
            <Loader2 className="size-6 animate-spin text-blue-500" />
            <span className="text-xs font-medium text-gray-600 dark:text-gray-300">{progress}%</span>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept={ACCEPT}
          onChange={handleSelect}
          disabled={disabled}
        />
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={openPicker} disabled={isBlocked}>
            <UploadCloud className="mr-1.5 size-4" />
            {value ? "Replace logo" : "Upload logo"}
          </Button>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRemove}
              disabled={disabled || isUploading}
              className="text-red-600 hover:text-red-700"
            >
              <Trash2 className="mr-1.5 size-4" />
              Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {!isCloudinaryConfigured
            ? "Upload service is not configured in this environment"
            : `PNG, JPG, WEBP or SVG, up to ${MAX_SIZE_MB}MB. A square logo on a transparent background prints best.`}
        </p>
      </div>
    </div>
  );
}
