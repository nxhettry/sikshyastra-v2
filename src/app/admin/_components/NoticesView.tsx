"use client";

import { useState } from "react";
import type {
  INotice,
  IAttachment,
  IExternalLink,
} from "@/service/notice/types";

interface PopulatedUser {
  _id: string;
  fullname: string;
  role: string;
  email: string;
}

interface PopulatedNotice
  extends Omit<
    INotice,
    "createdBy" | "_id" | "createdAt" | "updatedAt" | "expiresAt"
  > {
  _id: string;
  createdBy: PopulatedUser;
  createdAt: string;
  updatedAt: string;
  expiresAt?: string;
}
import {
  Plus,
  Edit,
  Trash2,
  Pin,
  PinOff,
  Calendar,
  User,
  FileText,
  Link2,
  Download,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import NoticeDrawer from "@/components/NoticeDrawer";
import {
  useNotices,
  useDeleteNotice,
  useTogglePinNotice,
} from "@/hooks/useNotice";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { bsSuffix } from "@/lib/bs-format";

export function NoticesView() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<PopulatedNotice | null>(
    null
  );
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [noticeToDelete, setNoticeToDelete] = useState<string | null>(null);

  const { data, isLoading } = useNotices();
  const deleteNotice = useDeleteNotice();
  const togglePin = useTogglePinNotice();

  const handleCreateNew = () => {
    setEditingNotice(null);
    setDrawerOpen(true);
  };

  const handleEdit = (notice: PopulatedNotice) => {
    setEditingNotice(notice);
    setDrawerOpen(true);
  };

  const handleDelete = (id: string) => {
    setNoticeToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (noticeToDelete) {
      await deleteNotice.mutateAsync(noticeToDelete);
      setDeleteDialogOpen(false);
      setNoticeToDelete(null);
    }
  };

  const handleTogglePin = async (id: string) => {
    await togglePin.mutateAsync(id);
  };

  const getNoticeTypeEmoji = (type: string) => {
    const emojiMap: Record<string, string> = {
      announcement: "📢",
      marksheet: "📄",
      grades: "📊",
      event: "🎉",
      holiday: "🏖️",
      urgent: "🚨",
      other: "📌",
    };
    return emojiMap[type] || "📌";
  };

  const getPriorityColor = (priority: string) => {
    const colorMap: Record<string, string> = {
      low: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      normal: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
      high: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
      critical: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    };
    return colorMap[priority] || colorMap.normal;
  };

  const getAudienceIcon = (audience: string) => {
    const iconMap: Record<string, string> = {
      all: "👥",
      students: "🎓",
      teachers: "👨‍🏫",
      parents: "👨‍👩‍👧",
      staff: "👔",
    };
    return iconMap[audience] || "👥";
  };

  const formatDate = (date: string | Date) => {
    return `${new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })}${bsSuffix(date)}`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const isExpired = (expiresAt?: string | Date) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Notices
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Create and manage school notices
          </p>
        </div>
        <Button onClick={handleCreateNew} className="gap-2 w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          Create Notice
        </Button>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          <Card className="p-6 text-center dark:bg-gray-800 dark:border-gray-700">
            <p className="text-gray-600 dark:text-gray-400">
              Loading notices...
            </p>
          </Card>
        ) : (data as { notices: PopulatedNotice[] })?.notices &&
          (data as { notices: PopulatedNotice[] }).notices.length > 0 ? (
          (data as { notices: PopulatedNotice[] }).notices.map(
            (notice: PopulatedNotice) => (
              <Card
                key={notice._id}
                className={`p-5 dark:bg-gray-800 dark:border-gray-700 transition-all hover:shadow-md ${
                  notice.isPinned ? "border-l-4 border-l-yellow-500" : ""
                } ${
                  !notice.isActive || isExpired(notice.expiresAt)
                    ? "opacity-60"
                    : ""
                }`}
              >
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2 mb-2">
                        <span className="text-2xl shrink-0">
                          {getNoticeTypeEmoji(notice.type)}
                        </span>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white wrap-break-words">
                            {notice.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <Badge
                              className={getPriorityColor(notice.priority)}
                            >
                              {notice.priority}
                            </Badge>
                            <Badge
                              variant="outline"
                              className="capitalize dark:border-gray-600"
                            >
                              {notice.type}
                            </Badge>
                            {!notice.isActive && (
                              <Badge
                                variant="outline"
                                className="bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400"
                              >
                                <EyeOff className="h-3 w-3 mr-1" />
                                Inactive
                              </Badge>
                            )}
                            {isExpired(notice.expiresAt) && (
                              <Badge
                                variant="outline"
                                className="bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400"
                              >
                                <AlertCircle className="h-3 w-3 mr-1" />
                                Expired
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleTogglePin(notice._id)}
                        className={`h-8 w-8 p-0 ${
                          notice.isPinned ? "text-yellow-600" : ""
                        }`}
                      >
                        {notice.isPinned ? (
                          <Pin className="h-4 w-4 fill-current" />
                        ) : (
                          <PinOff className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(notice)}
                        className="h-8 w-8 p-0 text-blue-600"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(notice._id)}
                        className="h-8 w-8 p-0 text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Content */}
                  {notice.content && (
                    <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                      {notice.content}
                    </p>
                  )}

                  {/* Target Audience */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      Audience:
                    </span>
                    {notice.targetAudience.map((audience) => (
                      <Badge
                        key={audience}
                        variant="outline"
                        className="text-xs dark:border-gray-600"
                      >
                        <span className="mr-1">
                          {getAudienceIcon(audience)}
                        </span>
                        {audience}
                      </Badge>
                    ))}
                  </div>

                  {/* Attachments */}
                  {notice.attachments && notice.attachments.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Attachments ({notice.attachments.length}):
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {notice.attachments.map(
                          (attachment: IAttachment, index: number) => (
                            <a
                              key={index}
                              href={attachment.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-2 rounded-lg border dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                              <FileText className="h-4 w-4 text-gray-500 shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">
                                  {attachment.name}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  {formatFileSize(attachment.size || 0)}
                                </p>
                              </div>
                              <Download className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                            </a>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {/* Links */}
                  {notice.links && notice.links.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Links ({notice.links.length}):
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {notice.links.map(
                          (link: IExternalLink, index: number) => (
                            <a
                              key={index}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                            >
                              <Link2 className="h-3 w-3" />
                              {link.label}
                            </a>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {/* Footer Info */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-500 dark:text-gray-400 pt-2 border-t dark:border-gray-700">
                    <div className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5" />
                      <span>
                        {notice.createdBy?.fullname || "Unknown"} (
                        {notice.createdBy?.role})
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Created: {formatDate(notice.createdAt)}</span>
                    </div>
                    {notice.expiresAt && (
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        <span
                          className={
                            isExpired(notice.expiresAt) ? "text-red-600" : ""
                          }
                        >
                          Expires: {formatDate(notice.expiresAt)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            )
          )
        ) : (
          <Card className="p-6 text-center dark:bg-gray-800 dark:border-gray-700">
            <p className="text-gray-600 dark:text-gray-400">
              No notices yet. Create your first notice!
            </p>
          </Card>
        )}
      </div>

      <NoticeDrawer
        open={drawerOpen}
        onOpenChange={() => setDrawerOpen(false)}
        notice={editingNotice ?? undefined}
        mode={editingNotice ? "edit" : "create"}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Notice</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this notice? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
