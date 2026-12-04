"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { format } from "date-fns";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Download,
  ExternalLink,
  Share2,
  FileText,
  File,
  AlertCircle,
  Info,
  Megaphone,
  User,
  Pin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useNotices } from "@/hooks/useNotice";
import { useAuth } from "@/hooks/useAuth";
import { roleToAudience } from "@/service/notice/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { bsSuffix } from "@/lib/bs-format";

// --- Interfaces ---
interface Attachment {
  name: string;
  url: string;
  fileType: string;
  size: number;
}
interface Link {
  url: string;
  label: string;
}
interface Notice {
  _id: string;
  title: string;
  content: string;
  type: string;
  priority: string;
  targetAudience: string[];
  attachments?: Attachment[];
  links?: Link[];
  createdBy?: { _id: string; fullname: string; email: string; role: string };
  expiresAt?: string;
  isPinned: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
interface NoticeResponse {
  notices: Notice[];
}

// --- Visual Helpers ---

const getNotificationIcon = (type: string) => {
  switch (type) {
    case "alert":
      return <AlertCircle className="h-5 w-5" />;
    case "warning":
      return <AlertCircle className="h-5 w-5" />;
    case "event":
      return <Calendar className="h-5 w-5" />;
    case "announcement":
      return <Megaphone className="h-5 w-5" />;
    default:
      return <Info className="h-5 w-5" />;
  }
};

const getNotificationStyles = (type: string) => {
  switch (type) {
    case "alert":
      return "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400";
    case "warning":
      return "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400";
    case "event":
      return "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400";
    case "announcement":
      return "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400";
    default:
      return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
  }
};

const getFileIcon = (fileType: string) => {
  if (fileType.includes("pdf"))
    return <FileText className="h-5 w-5 text-red-500" />;
  if (fileType.includes("sheet") || fileType.includes("excel"))
    return <FileText className="h-5 w-5 text-green-500" />;
  if (fileType.includes("doc"))
    return <FileText className="h-5 w-5 text-blue-500" />;
  return <File className="h-5 w-5 text-gray-500" />;
};

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
};

const isImage = (attachment: Attachment) => {
  const type = attachment.fileType?.toLowerCase() || "";
  const name = attachment.name?.toLowerCase() || "";
  return (
    type.includes("image") || /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/.test(name)
  );
};

// --- Main Component ---

export default function NotificationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isLoading } = useNotices({
    targetAudience: roleToAudience(user?.role),
    isActive: true,
  });

  const notice = (data as NoticeResponse)?.notices?.find(
    (n: Notice) => n._id === params.id
  ) as Notice | undefined;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: notice?.title,
          text: notice?.content,
          url: window.location.href,
        });
      } catch (error) {
        console.error(error);
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied");
    }
  };

  const filterAttachments = (list: Attachment[] = []) => {
    if (!searchQuery) return list;
    const lowerQ = searchQuery.toLowerCase();
    return list.filter((item) => item.name.toLowerCase().includes(lowerQ));
  };

  if (isLoading)
    return (
      <div className="min-h-screen bg-white dark:bg-gray-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );

  if (!notice)
    return (
      <div className="min-h-screen bg-white dark:bg-gray-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="h-16 w-16 bg-gray-50 dark:bg-gray-900 rounded-full flex items-center justify-center mb-4">
          <AlertCircle className="h-8 w-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Notice not found
        </h3>
        <Button variant="ghost" className="mt-4" onClick={() => router.back()}>
          Go Back
        </Button>
      </div>
    );

  const filteredAttachments = filterAttachments(notice.attachments);
  const images = filteredAttachments.filter(isImage);
  const documents = filteredAttachments.filter((a) => !isImage(a));
  const hasLinks = notice.links && notice.links.length > 0;

  // UX Tweak: If there is exactly one image, we show it full width (hero style)
  const isSingleImage = images.length === 1;

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 pb-10 font-sans">
      {/* 1. Header Navigation */}
      <header className="sticky top-0 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl px-4 h-14 z-50 flex items-center justify-between border-b border-gray-100 dark:border-gray-800">
        <Button
          variant="ghost"
          size="icon"
          className="-ml-2 rounded-full h-10 w-10"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-200" />
        </Button>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full h-10 w-10"
            onClick={handleShare}
          >
            <Share2 className="h-5 w-5 text-gray-700 dark:text-gray-200" />
          </Button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto">
        {/* 2. Notice Header Info */}
        <div className="px-5 pt-6 pb-4">
          {/* Type Badge & Date */}
          <div className="flex items-center justify-between mb-4">
            <div
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wide",
                getNotificationStyles(notice.type)
              )}
            >
              {getNotificationIcon(notice.type)}
              <span>{notice.type}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-400 font-medium">
              <Clock className="h-3.5 w-3.5" />
              {format(new Date(notice.createdAt), "MMM d")}
              {bsSuffix(notice.createdAt)}
            </div>
          </div>

          {/* Title */}
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-50 leading-tight mb-4">
            {notice.title}
          </h1>

          {/* Author Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border-2 border-white dark:border-gray-800 shadow-sm">
                <AvatarFallback className="bg-gray-100 text-gray-600 font-semibold text-sm">
                  {notice.createdBy?.fullname?.[0] || (
                    <User className="h-4 w-4" />
                  )}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {notice.createdBy?.fullname || "School Admin"}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {notice.createdBy?.role || "Administrator"}
                </p>
              </div>
            </div>

            {notice.isPinned && (
              <Badge
                variant="secondary"
                className="bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 border-none gap-1"
              >
                <Pin className="h-3 w-3 fill-current" /> Pinned
              </Badge>
            )}
          </div>
        </div>

        {/* 3. Text Content */}
        <div className="px-5 mb-8">
          <div className="prose prose-gray dark:prose-invert max-w-none">
            <p className="text-[16px] leading-relaxed text-gray-600 dark:text-gray-300 whitespace-pre-wrap">
              {notice.content}
            </p>
          </div>
        </div>

        {/* 4. Images Section (Smart Layout) */}
        {images.length > 0 && (
          <div className="mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="px-5 mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                Gallery
              </h3>
              {images.length > 1 && (
                <span className="text-xs text-gray-400">
                  {images.length} photos
                </span>
              )}
            </div>

            {/* Conditional Rendering: Single Image vs Carousel */}
            {isSingleImage ? (
              <div className="px-5">
                <div className="relative rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 aspect-video sm:aspect-auto">
                  <img
                    src={images[0].url}
                    alt={images[0].name}
                    className="w-full h-auto max-h-[500px] object-cover"
                    onClick={() => window.open(images[0].url, "_blank")}
                  />
                  <Button
                    size="icon"
                    variant="secondary"
                    className="absolute bottom-3 right-3 h-9 w-9 rounded-full shadow-lg bg-white/90 backdrop-blur-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(images[0].url, "_blank");
                    }}
                  >
                    <Download className="h-4 w-4 text-gray-700" />
                  </Button>
                </div>
              </div>
            ) : (
              <ScrollArea className="w-full whitespace-nowrap pb-4">
                <div className="flex w-max space-x-3 px-5">
                  {images.map((img, i) => (
                    <div
                      key={i}
                      className="relative shrink-0 w-[280px] h-[350px] rounded-2xl overflow-hidden border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 shadow-sm snap-center"
                    >
                      <img
                        src={img.url}
                        alt={img.name}
                        className="w-full h-full object-contain"
                        onClick={() => window.open(img.url, "_blank")}
                      />
                    </div>
                  ))}
                </div>
                <ScrollBar orientation="horizontal" className="hidden" />
              </ScrollArea>
            )}
          </div>
        )}

        {/* 5. Documents & Links */}
        {(documents.length > 0 || hasLinks) && (
          <div className="px-5 space-y-6">
            {/* Attachments List */}
            {documents.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-3">
                  Attachments
                </h3>
                <div className="space-y-3">
                  {documents.map((doc, i) => (
                    <div
                      key={i}
                      className="group flex items-center gap-3 p-3 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                      onClick={() => window.open(doc.url, "_blank")}
                    >
                      <div className="h-10 w-10 rounded-full bg-white dark:bg-gray-950 flex items-center justify-center border border-gray-100 dark:border-gray-800 shadow-sm shrink-0 group-hover:scale-105 transition-transform">
                        {getFileIcon(doc.fileType)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                          {doc.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatFileSize(doc.size)}
                        </p>
                      </div>
                      <div className="h-8 w-8 rounded-full flex items-center justify-center text-gray-300 group-hover:text-primary transition-colors">
                        <Download className="h-4 w-4" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Links List */}
            {hasLinks && (
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-3">
                  Relevant Links
                </h3>
                <div className="grid gap-2">
                  {notice.links?.map((link, i) => (
                    <a
                      key={i}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 p-3 rounded-xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/20 text-blue-700 dark:text-blue-300 hover:bg-blue-100/50 transition-colors"
                    >
                      <div className="p-1.5 bg-blue-100 dark:bg-blue-900/40 rounded-full">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-sm font-medium truncate">
                        {link.label || link.url}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 6. Footer Meta */}
        <div className="px-5 mt-8 mb-4">
          {notice.expiresAt && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-900 text-xs text-gray-500 border border-gray-100 dark:border-gray-800">
              <Clock className="h-3 w-3" />
              <span>
                Expires on {format(new Date(notice.expiresAt), "MMMM d, yyyy")}
                {bsSuffix(notice.expiresAt)}
              </span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
