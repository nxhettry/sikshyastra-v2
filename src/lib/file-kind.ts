export type FileKind = "slides" | "document" | "pdf" | "image" | "file";

const EXTENSION_KIND: Record<string, FileKind> = {
  ppt: "slides",
  pptx: "slides",
  doc: "document",
  docx: "document",
  pdf: "pdf",
  jpg: "image",
  jpeg: "image",
  png: "image",
  webp: "image",
  gif: "image",
};

export const fileExtension = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

export const fileKind = (file: { name: string; type?: string }): FileKind => {
  if (file.type?.startsWith("image/")) return "image";
  return EXTENSION_KIND[fileExtension(file.name)] ?? "file";
};

export const formatFileSize = (bytes?: number) => {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};
