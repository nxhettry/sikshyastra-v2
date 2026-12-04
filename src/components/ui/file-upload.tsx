"use client";

import { useCallback, useRef, useState } from "react";
import { UploadCloud, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { isCloudinaryConfigured, useCloudinaryUpload } from "@/hooks/useCloudinaryUpload";

interface FileUploadProps {
  onUploadComplete: (
    url: string,
    name: string,
    size: number,
    type: string
  ) => void;
  maxSizeMB?: number;
  accept?: string;
  allowMultiple?: boolean;
  helperText?: string;
  // Cloudinary folder to upload into — pass the current school's slug/id so
  // each tenant's uploads land under their own namespace.
  folder?: string;
}

export const FileUpload = ({
  onUploadComplete,
  maxSizeMB = 20,
  accept = ".jpg,.jpeg,.png,.pdf,.xlsx,.xls,.doc,.docx,.gif",
  allowMultiple = false,
  helperText,
  folder,
}: FileUploadProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [currentFileName, setCurrentFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { upload, isUploading, progress } = useCloudinaryUpload();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const validateAndUpload = useCallback(
    async (incomingFiles: File[]) => {
      if (!isCloudinaryConfigured) {
        toast.error("File uploads are not configured", {
          description:
            "Set the Cloudinary environment variables to enable the document vault.",
        });
        return;
      }

      const MAX_SIZE = maxSizeMB * 1024 * 1024;
      const filesToUpload = allowMultiple ? incomingFiles : [incomingFiles[0]];
      let uploadedCount = 0;

      for (const file of filesToUpload) {
        if (file.size > MAX_SIZE) {
          toast.error("File is too large", {
            description: `Maximum file size is ${maxSizeMB}MB`,
          });
          continue;
        }

        setCurrentFileName(file.name);

        try {
          const result = await upload(file, { folder });
          onUploadComplete(result.url, result.name, result.size, result.type);
          uploadedCount += 1;
        } catch (error) {
          console.error("Upload error:", error);
          toast.error(`Failed to upload ${file.name}`, {
            description: "Please check your internet connection and try again.",
          });
        }
      }

      if (uploadedCount > 0) {
        toast.success(
          uploadedCount > 1
            ? `${uploadedCount} files uploaded successfully`
            : "File uploaded successfully"
        );
      }
      setCurrentFileName("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [allowMultiple, folder, maxSizeMB, onUploadComplete, upload]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        validateAndUpload(Array.from(files));
      }
    },
    [validateAndUpload]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        validateAndUpload(Array.from(files));
      }
    },
    [validateAndUpload]
  );

  return (
    <div className="w-full space-y-4">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={cn(
          "relative border-2 border-dashed rounded-xl p-8 transition-all duration-200 cursor-pointer flex flex-col items-center justify-center text-center gap-3",
          isDragging
            ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
            : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-gray-50/50 dark:bg-gray-800/50",
          (isUploading || !isCloudinaryConfigured) && "pointer-events-none opacity-50"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFileSelect}
          accept={accept}
          multiple={allowMultiple}
        />

        {isUploading ? (
          <div className="flex flex-col items-center gap-2 w-full max-w-xs">
            <Loader2 className="h-10 w-10 text-blue-500 animate-spin" />
            <p className="text-sm font-medium text-gray-600">
              Uploading {currentFileName || "file"}... {progress}%
            </p>

            <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="p-4 bg-white dark:bg-gray-800 rounded-full shadow-sm">
              <UploadCloud className="h-8 w-8 text-blue-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Click to upload{" "}
                <span className="text-gray-400 font-normal">
                  or drag and drop
                </span>
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {!isCloudinaryConfigured
                  ? "Upload service is not configured in this environment"
                  : helperText || `Allowed files (max ${maxSizeMB}MB per file)`}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
