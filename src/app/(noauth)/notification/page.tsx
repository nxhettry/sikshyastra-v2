"use client";

import {
  ArrowLeft,
  Bell,
  Clock,
  AlertCircle,
  Info,
  Megaphone,
  Pin,
  Paperclip,
  Calendar,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BottomNav } from "../_components/BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { useNotices } from "@/hooks/useNotice";
import { roleToAudience } from "@/service/notice/types";
import { formatDistanceToNow } from "date-fns";

interface Attachment {
  name: string;
  url: string;
  fileType: string;
  size: number;
}

interface Link {
  url: string;
  title?: string;
  description?: string;
}

interface NoticeResponse {
  notices: Notice[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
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

const getNotificationColor = (type: string) => {
  switch (type) {
    case "alert":
      return "bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400";
    case "warning":
      return "bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400";
    case "event":
      return "bg-purple-50 dark:bg-purple-950 border-purple-200 dark:border-purple-800 text-purple-600 dark:text-purple-400";
    case "announcement":
      return "bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400";
    default:
      return "bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800 text-green-600 dark:text-green-400";
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "urgent":
      return "bg-red-500 text-white";
    case "high":
      return "bg-orange-500 text-white";
    case "normal":
      return "bg-blue-500 text-white";
    default:
      return "bg-gray-500 text-white";
  }
};

export default function NotificationPage() {
  const router = useRouter();
  const { user } = useAuth();

  const { data, isLoading } = useNotices({
    targetAudience: roleToAudience(user?.role),
    isActive: true,
  });

  const notices = (data as NoticeResponse)?.notices || [];

  const pinnedNotices = notices.filter((notice: Notice) => notice.isPinned);
  const regularNotices = notices.filter((notice: Notice) => !notice.isPinned);

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 font-sans pb-24">
      <header className="sticky top-0 bg-gray-50/50 dark:bg-gray-950 px-6 pt-12 pb-6 backdrop-blur-lg bg-opacity-80">
        <div className="flex items-center gap-4 mb-6">
          <Button
            size="icon"
            variant="outline"
            onClick={() => router.back()}
            className="h-10 w-10 rounded-xl border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900"
          >
            <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Notifications
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {notices.length} notification{notices.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </header>

      <main className="px-6 space-y-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
              Loading notifications...
            </p>
          </div>
        ) : notices.length === 0 ? (
          <Card className="rounded-2xl bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800">
            <CardContent className="pt-12 pb-12 text-center">
              <Bell className="h-16 w-16 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                No notifications
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                You&apos;re all caught up! Check back later for updates.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {pinnedNotices.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <Pin className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                    Pinned
                  </h2>
                </div>
                {pinnedNotices.map((notice: Notice) => (
                  <NoticeCard
                    key={notice._id}
                    notice={notice}
                    router={router}
                  />
                ))}
              </div>
            )}

            {regularNotices.length > 0 && (
              <div className="space-y-3">
                {pinnedNotices.length > 0 && (
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide px-1 pt-2">
                    Recent
                  </h2>
                )}
                {regularNotices.map((notice: Notice) => (
                  <NoticeCard
                    key={notice._id}
                    notice={notice}
                    router={router}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <BottomNav userRole={user?.role} />
    </div>
  );
}

function NoticeCard({
  notice,
  router,
}: {
  notice: Notice;
  router: ReturnType<typeof useRouter>;
}) {
  const hasAttachments = notice.attachments && notice.attachments.length > 0;
  const hasLinks = notice.links && notice.links.length > 0;
  const timeAgo = formatDistanceToNow(new Date(notice.createdAt), {
    addSuffix: true,
  });

  return (
    <Card
      onClick={() => router.push(`/notification/${notice._id}`)}
      className={`rounded-2xl border transition-all cursor-pointer hover:shadow-lg active:scale-[0.98] ${
        notice.isPinned
          ? "bg-linear-to-br from-blue-50 to-white dark:from-blue-950/20 dark:to-gray-900 border-blue-300 dark:border-blue-800 shadow-md"
          : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800"
      }`}
    >
      <CardContent className="p-4">
        <div className="flex gap-3">
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${getNotificationColor(
              notice.type
            )}`}
          >
            {getNotificationIcon(notice.type)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                    {notice.title}
                  </h3>
                  {notice.isPinned && (
                    <Pin className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 fill-current" />
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge
                    variant="secondary"
                    className={`text-xs ${getPriorityColor(notice.priority)}`}
                  >
                    {notice.priority}
                  </Badge>
                  <Badge variant="outline" className="text-xs capitalize">
                    {notice.type}
                  </Badge>
                </div>
              </div>
            </div>

            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-3">
              {notice.content}
            </p>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-500">
                <div className="flex items-center gap-1.5">
                  <User className="h-3 w-3" />
                  <span className="truncate max-w-[120px]">
                    {notice.createdBy?.fullname || "Unknown"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3 w-3" />
                  <span>{timeAgo}</span>
                </div>
              </div>

              {(hasAttachments || hasLinks) && (
                <div className="flex items-center gap-2">
                  {hasAttachments && (
                    <Badge variant="secondary" className="text-xs gap-1">
                      <Paperclip className="h-3 w-3" />
                      {notice.attachments?.length || 0}
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
