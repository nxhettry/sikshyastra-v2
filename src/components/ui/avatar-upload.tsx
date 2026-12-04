"use client";

import { useCallback, useRef } from "react";
import { Camera, Loader2, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isCloudinaryConfigured, useCloudinaryUpload } from "@/hooks/useCloudinaryUpload";

const MAX_SIZE_MB = 2;
const ACCEPT = ".jpg,.jpeg,.png,.webp";

interface AvatarUploadProps {
  value?: string;
  onChange: (url: string) => void | Promise<void>;
  // Cloudinary folder — pass the current school's slug/id so uploads land
  // under that tenant's own namespace (same convention as FileUpload).
  folder?: string;
  disabled?: boolean;
  className?: string;
  fallbackLabel?: string;
}

/**
 * Compact circular photo picker (student MIS photo, staff photo, …) — same
 * direct-to-Cloudinary upload as FileUpload's document vault, just a
 * different, avatar-shaped surface for a single image.
 */
export function AvatarUpload({
  value,
  onChange,
  folder,
  disabled,
  className,
  fallbackLabel,
}: AvatarUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { upload, isUploading, progress } = useCloudinaryUpload();

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      // Reset before validation too, so choosing the same file can be retried.
      e.target.value = "";
      if (!file) return;

      if (!isCloudinaryConfigured) {
        toast.error("Photo uploads are not configured", {
          description: "Set the Cloudinary environment variables to enable this.",
        });
        return;
      }

      if (!file.type.startsWith("image/")) {
        toast.error("Please choose an image file");
        return;
      }

      if (file.size >= MAX_SIZE_MB * 1024 * 1024) {
        toast.error("Image is too large", {
          description: `Please choose an image smaller than ${MAX_SIZE_MB}MB`,
        });
        return;
      }

      try {
        const result = await upload(file, { folder });
        await onChange(result.url);
      } catch (error) {
        console.error("Photo upload error:", error);
        toast.error("Failed to upload photo", {
          description: error instanceof Error ? error.message : "Please try again.",
        });
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [folder, onChange, upload]
  );

  const handleRemove = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (disabled || isUploading) return;
      try {
        await onChange("");
      } catch (error) {
        toast.error("Failed to remove photo", {
          description: error instanceof Error ? error.message : "Please try again.",
        });
      }
    },
    [disabled, isUploading, onChange]
  );

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !disabled && !isUploading) {
            fileInputRef.current?.click();
          }
        }}
        className={cn(
          "group relative size-20 shrink-0 cursor-pointer rounded-full ring-2 ring-transparent transition hover:ring-blue-400",
          (disabled || !isCloudinaryConfigured) && "pointer-events-none opacity-60"
        )}
      >
        <Avatar className="size-20">
          <AvatarImage src={value || undefined} alt="Student photo" className="object-cover" />
          <AvatarFallback>
            <UserRound className="size-8 text-gray-400" />
          </AvatarFallback>
        </Avatar>

        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/0 transition group-hover:bg-black/40">
          {isUploading ? (
            <Loader2 className="size-5 animate-spin text-white" />
          ) : (
            <Camera className="size-5 text-white opacity-0 transition group-hover:opacity-100" />
          )}
        </div>

        {value && !isUploading && (
          <Button
            type="button"
            variant="destructive"
            size="icon"
            onClick={handleRemove}
            disabled={disabled}
            className="absolute -right-1 -top-1 size-6 rounded-full shadow"
            aria-label="Remove photo"
          >
            <X className="size-3" />
          </Button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept={ACCEPT}
          onChange={handleFileSelect}
          disabled={disabled}
        />
      </div>

      <div className="text-sm text-gray-500 dark:text-gray-400">
        {isUploading ? (
          <span>Uploading… {progress}%</span>
        ) : (
          <>
            <p className="font-medium text-gray-700 dark:text-gray-200">
              {fallbackLabel || "Student photo"}
            </p>
            <p className="text-xs">
              {!isCloudinaryConfigured
                ? "Upload service is not configured in this environment"
                : `JPG, PNG or WEBP, smaller than ${MAX_SIZE_MB}MB`}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
