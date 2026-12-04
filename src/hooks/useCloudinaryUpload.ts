import { useCallback, useRef, useState } from "react";
import axios from "axios";

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();

export const isCloudinaryConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

export interface CloudinaryUploadResult {
  url: string;
  name: string;
  size: number;
  type: string;
}

interface UploadOptions {
  // Cloudinary folder to upload into — pass the current school's slug/id so
  // each tenant's uploads land under their own namespace.
  folder?: string;
  onProgress?: (percent: number) => void;
}

/**
 * Single-file direct-to-Cloudinary upload, shared by every uploader in the
 * app (document vault, student photo, …) so the REST call, resource-type
 * routing, and progress tracking live in exactly one place.
 */
export function useCloudinaryUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  // Guards against a stale response overwriting state after a newer upload
  // started (e.g. the user swaps the photo again before the first finishes).
  const requestIdRef = useRef(0);

  const upload = useCallback(
    async (file: File, options: UploadOptions = {}): Promise<CloudinaryUploadResult> => {
      if (!CLOUD_NAME || !UPLOAD_PRESET) {
        throw new Error(
          "Upload service is not configured — set the Cloudinary environment variables."
        );
      }

      const requestId = ++requestIdRef.current;
      const formData = new FormData();
      formData.append("file", file);
      // This must name an unsigned preset in the selected cloud. API keys and
      // secrets are not needed for this browser-side upload flow.
      formData.append("upload_preset", UPLOAD_PRESET);
      if (options.folder) {
        formData.append("folder", options.folder);
      }

      // Cloudinary classifies PDFs/Office docs under the `image` resource type,
      // whose delivery is blocked by default (PDF/ZIP security setting). Routing
      // non-images to `raw` makes them deliverable without relying on that toggle.
      const resourceType = file.type.startsWith("image/") ? "image" : "raw";

      setIsUploading(true);
      setProgress(0);

      try {
        const response = await axios.post(
          `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`,
          formData,
          {
            onUploadProgress: (progressEvent) => {
              if (!progressEvent.total || requestId !== requestIdRef.current) return;
              const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              setProgress(percent);
              options.onProgress?.(percent);
            },
          }
        );

        const data = response.data;
        return {
          url: data.secure_url,
          name: file.name,
          size: data.bytes,
          type: file.type || data.format,
        };
      } catch (error) {
        if (axios.isAxiosError<{ error?: { message?: string } }>(error)) {
          const message = error.response?.data?.error?.message;
          if (message) throw new Error(message);
        }
        throw error;
      } finally {
        if (requestId === requestIdRef.current) {
          setIsUploading(false);
          setProgress(0);
        }
      }
    },
    []
  );

  return { upload, isUploading, progress, isConfigured: isCloudinaryConfigured };
}
