"use client";

import { useState, useEffect } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import type {
  CreateNoticeSchemaType,
  AttachmentSchemaType,
  LinkSchemaType,
} from "@/service/notice/schema";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import {
  Loader2,
  Plus,
  X,
  Calendar,
  FileText,
  File,
  Image,
} from "lucide-react";
import { toast } from "sonner";
import { FileUpload } from "@/components/ui/file-upload";
import { DualDateInput } from "@/components/DualDateInput";
import { useCreateNotice, useUpdateNotice } from "@/hooks/useNotice";

interface PopulatedUser {
  _id: string;
  fullname: string;
  role: string;
  email: string;
}

interface PopulatedNotice {
  _id: string;
  title: string;
  content?: string;
  type:
    | "announcement"
    | "marksheet"
    | "grades"
    | "event"
    | "holiday"
    | "urgent"
    | "other";
  priority: "low" | "normal" | "high" | "critical";
  targetAudience: ("all" | "teachers" | "students" | "parents" | "staff")[];
  attachments: AttachmentSchemaType[];
  links: LinkSchemaType[];
  createdBy: PopulatedUser;
  expiresAt?: string;
  isPinned: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface NoticeDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notice?: PopulatedNotice;
  mode?: "create" | "edit";
}

const NOTICE_EXPIRY_DEFAULT_DAYS = 30;
const DEFAULT_EXPIRES_AT = (() => {
  const date = new Date();
  date.setDate(date.getDate() + NOTICE_EXPIRY_DEFAULT_DAYS);
  return date.toISOString().split("T")[0];
})();

const NOTICE_TYPES = [
  { value: "announcement", label: "📢 Announcement" },
  { value: "marksheet", label: "📄 Marksheet" },
  { value: "grades", label: "📊 Grades" },
  { value: "event", label: "🎉 Event" },
  { value: "holiday", label: "🏖️ Holiday" },
  { value: "urgent", label: "🚨 Urgent" },
  { value: "other", label: "📌 Other" },
];

const PRIORITY_LEVELS = [
  {
    value: "low",
    label: "Low",
    color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  },
  {
    value: "normal",
    label: "Normal",
    color: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
  },
  {
    value: "high",
    label: "High",
    color:
      "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  },
  {
    value: "critical",
    label: "Critical",
    color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  },
];

const TARGET_AUDIENCES = [
  { value: "all", label: "Everyone", icon: "👥" },
  { value: "student", label: "Students", icon: "🎓" },
  { value: "teacher", label: "Teachers", icon: "👨‍🏫" },
  { value: "parent", label: "Parents", icon: "👨‍👩‍👧" },
  { value: "staff", label: "Staff", icon: "👔" },
];

const NoticeDrawer = ({
  open,
  onOpenChange,
  notice,
  mode = "create",
}: NoticeDrawerProps) => {
  const isEditMode = mode === "edit" && !!notice;
  const [uploadedFiles, setUploadedFiles] = useState<
    Array<{ name: string; url: string; size: number; type: string }>
  >([]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateNoticeSchemaType>({
    defaultValues: {
      title: "",
      content: "",
      type: "announcement",
      priority: "normal",
      targetAudience: ["students"],
      links: [],
      expiresAt: DEFAULT_EXPIRES_AT,
      isPinned: false,
      isActive: true,
    },
  });

  const {
    fields: linkFields,
    append: appendLink,
    remove: removeLink,
  } = useFieldArray({
    control,
    name: "links",
  });

  const watchType = watch("type");
  const watchPriority = watch("priority");
  const watchTargetAudience = watch("targetAudience");
  const watchIsPinned = watch("isPinned");
  const watchIsActive = watch("isActive");

  useEffect(() => {
    if (open && isEditMode && notice) {
      reset({
        title: notice.title || "",
        content: notice.content || "",
        type: notice.type || "announcement",
        priority: notice.priority || "normal",
        targetAudience: notice.targetAudience || ["students"],
        links: notice.links || [],
        expiresAt: notice.expiresAt
          ? new Date(notice.expiresAt).toISOString().split("T")[0]
          : DEFAULT_EXPIRES_AT,
        isPinned: notice.isPinned || false,
        isActive: notice.isActive !== undefined ? notice.isActive : true,
      });

      if (notice.attachments && notice.attachments.length > 0) {
        setUploadedFiles(
          notice.attachments.map((att: AttachmentSchemaType) => ({
            name: att.name,
            url: att.url,
            size: att.size || 0,
            type: att.fileType || "other",
          }))
        );
      } else {
        setUploadedFiles([]);
      }
    } else if (open && !isEditMode) {
      reset({
        title: "",
        content: "",
        type: "announcement",
        priority: "normal",
        targetAudience: ["students"],
        links: [],
        expiresAt: DEFAULT_EXPIRES_AT,
        isPinned: false,
        isActive: true,
      });
      setUploadedFiles([]);
    }
  }, [open, isEditMode, notice, reset]);

  const toggleAudience = (audience: string) => {
    const currentAudiences = watchTargetAudience || [];

    if (audience === "all") {
      setValue("targetAudience", ["all"]);
    } else {
      const filteredAudiences = currentAudiences.filter((a) => a !== "all");

      if (
        filteredAudiences.includes(
          audience as "teachers" | "students" | "parents" | "staff"
        )
      ) {
        const newAudiences = filteredAudiences.filter((a) => a !== audience);
        setValue(
          "targetAudience",
          newAudiences.length > 0 ? newAudiences : ["students"]
        );
      } else {
        setValue("targetAudience", [
          ...filteredAudiences,
          audience as "teachers" | "students" | "parents" | "staff",
        ]);
      }
    }
  };

  const handleFileUploadComplete = (
    url: string,
    name: string,
    size: number,
    type: string
  ) => {
    const totalSize = uploadedFiles.reduce((sum, f) => sum + f.size, 0) + size;

    if (totalSize > 20 * 1024 * 1024) {
      toast.warning("Total attachments size cannot exceed 20MB");
      return;
    }

    setUploadedFiles([...uploadedFiles, { name, url, size, type }]);
  };

  const removeFile = (index: number) => {
    setUploadedFiles(uploadedFiles.filter((_, i) => i !== index));
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith("image/") || fileType.match(/jpe?g|png|gif/i))
      return <Image className="h-5 w-5" aria-label="Image file" />;
    if (fileType.includes("pdf")) return <FileText className="h-5 w-5" />;
    if (
      fileType.includes("sheet") ||
      fileType.includes("excel") ||
      fileType.includes("xls")
    )
      return <FileText className="h-5 w-5" />;
    return <File className="h-5 w-5" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const createNoticeMutation = useCreateNotice();
  const updateNoticeMutation = useUpdateNotice();

  const onSubmit = async (data: CreateNoticeSchemaType) => {
    const attachments = uploadedFiles.map((file) => ({
      name: file.name,
      url: file.url,
      fileType: getFileTypeCategory(file.type),
      size: file.size,
    }));

    const noticeData = {
      ...data,
      attachments,
    };

    try {
      if (isEditMode && notice?._id) {
        await updateNoticeMutation.mutateAsync(
          {
            id: notice._id,
            data: noticeData,
          },
          {
            onSuccess: () => {
              reset();
              setUploadedFiles([]);
              onOpenChange(false);
            },
          }
        );
      } else {
        await createNoticeMutation.mutateAsync(noticeData, {
          onSuccess: () => {
            reset();
            setUploadedFiles([]);
            onOpenChange(false);
          },
        });
      }
    } catch (error) {
      console.error("Error submitting notice:", error);
    }
  };

  const getFileTypeCategory = (
    mimeType: string
  ): "image" | "pdf" | "excel" | "doc" | "other" => {
    if (mimeType.startsWith("image/")) return "image";
    if (mimeType.includes("pdf")) return "pdf";
    if (
      mimeType.includes("sheet") ||
      mimeType.includes("excel") ||
      mimeType.includes("xls")
    )
      return "excel";
    if (mimeType.includes("doc")) return "doc";
    return "other";
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-2xl p-0 overflow-hidden dark:bg-gray-950"
      >
        <div className="h-full flex flex-col">
          <SheetHeader className="px-6 pt-6 pb-4 border-b dark:border-gray-800 shrink-0">
            <SheetTitle className="text-2xl font-bold dark:text-gray-100">
              {isEditMode ? "Edit Notice" : "Create Notice"}
            </SheetTitle>
            <SheetDescription>
              {isEditMode
                ? "Update notice information"
                : "Create a new notice for your school community"}
            </SheetDescription>
          </SheetHeader>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex-1 overflow-y-auto px-6 py-6 space-y-5"
          >
            {/* Notice Title */}
            <div className="space-y-2">
              <Label
                htmlFor="title"
                className="text-sm font-medium dark:text-gray-200"
              >
                Notice Title
                <span className="text-red-500 ml-1">*</span>
              </Label>
              <Input
                id="title"
                {...register("title")}
                maxLength={150}
                placeholder="Enter a clear and concise title..."
                className="h-10 rounded-lg"
              />
              {errors.title && (
                <p className="text-xs text-red-500">
                  {String(errors.title.message)}
                </p>
              )}
            </div>

            {/* Notice Type & Priority - Grid */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium dark:text-gray-200">
                  Notice Type
                  <span className="text-red-500 ml-1">*</span>
                </Label>
                <Select
                  value={watchType}
                  onValueChange={(value) =>
                    setValue(
                      "type",
                      value as
                        | "announcement"
                        | "marksheet"
                        | "grades"
                        | "event"
                        | "holiday"
                        | "urgent"
                        | "other"
                    )
                  }
                >
                  <SelectTrigger className="h-10 rounded-lg">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {NOTICE_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.type && (
                  <p className="text-xs text-red-500">
                    {String(errors.type?.message || "")}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium dark:text-gray-200">
                  Priority Level
                  <span className="text-red-500 ml-1">*</span>
                </Label>
                <Select
                  value={watchPriority}
                  onValueChange={(value) =>
                    setValue(
                      "priority",
                      value as "low" | "normal" | "high" | "critical"
                    )
                  }
                >
                  <SelectTrigger className="h-10 rounded-lg">
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITY_LEVELS.map((priority) => (
                      <SelectItem key={priority.value} value={priority.value}>
                        {priority.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Target Audience - Compact */}
            <div className="space-y-2">
              <Label className="text-sm font-medium dark:text-gray-200">
                Target Audience
                <span className="text-red-500 ml-1">*</span>
              </Label>
              <div className="flex flex-wrap gap-2">
                {TARGET_AUDIENCES.map((audience) => {
                  const isSelected = watchTargetAudience?.includes(
                    audience.value as
                      | "all"
                      | "teachers"
                      | "students"
                      | "parents"
                      | "staff"
                  );
                  return (
                    <button
                      key={audience.value}
                      type="button"
                      onClick={() => toggleAudience(audience.value)}
                      className={`px-3 py-1.5 rounded-lg border text-sm transition-all ${
                        isSelected
                          ? "border-primary bg-primary text-white"
                          : "border-gray-300 dark:border-gray-700 hover:border-primary/50"
                      }`}
                    >
                      <span className="mr-1">{audience.icon}</span>
                      {audience.label}
                    </button>
                  );
                })}
              </div>
              {errors.targetAudience && (
                <p className="text-xs text-red-500">
                  {String(errors.targetAudience.message)}
                </p>
              )}
            </div>

            {/* Notice Content */}
            <div className="space-y-2">
              <Label
                htmlFor="content"
                className="text-sm font-medium dark:text-gray-200"
              >
                Content{" "}
                <span className="text-gray-400 font-normal text-xs">
                  (Optional)
                </span>
              </Label>
              <Textarea
                id="content"
                {...register("content")}
                maxLength={5000}
                placeholder="Enter detailed content..."
                className="min-h-[100px] rounded-lg resize-none"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {watch("content")?.length || 0} / 5000
              </p>
              {errors.content && (
                <p className="text-sm text-red-500">
                  {String(errors.content?.message || "")}
                </p>
              )}
            </div>

            {/* Attachments Upload */}
            <div className="space-y-2">
              <Label className="text-sm font-medium dark:text-gray-200">
                Attachments{" "}
                <span className="text-gray-400 font-normal text-xs">
                  (Optional)
                </span>
              </Label>

              <FileUpload onUploadComplete={handleFileUploadComplete} />

              {uploadedFiles.length > 0 && (
                <div className="space-y-1.5 mt-3">
                  <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    Uploaded Files ({uploadedFiles.length})
                  </p>
                  {uploadedFiles.map((file, index) => (
                    <Card
                      key={index}
                      className="p-2 dark:bg-gray-900 flex items-center gap-2"
                    >
                      <div className="text-gray-500 dark:text-gray-400">
                        {getFileIcon(file.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium dark:text-gray-200 truncate">
                          {file.name}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {formatFileSize(file.size)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                        className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </Card>
                  ))}
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Total:{" "}
                    {formatFileSize(
                      uploadedFiles.reduce((sum, f) => sum + f.size, 0)
                    )}{" "}
                    / 20 MB
                  </p>
                </div>
              )}
            </div>

            {/* Links - Dynamic Array */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium dark:text-gray-200">
                  Links{" "}
                  <span className="text-gray-400 font-normal text-xs">
                    (Optional)
                  </span>
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendLink({ label: "", url: "" })}
                  disabled={linkFields.length >= 10}
                  className="gap-2 h-8"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
              {linkFields.length > 0 && (
                <div className="space-y-2">
                  {linkFields.map((field, index) => (
                    <Card key={field.id} className="p-3 dark:bg-gray-900">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium dark:text-gray-200">
                            Link {index + 1}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeLink(index)}
                            className="h-6 w-6 p-0 text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <Input
                          {...register(`links.${index}.label`)}
                          placeholder="Label"
                          className="h-9 rounded-lg text-sm"
                        />
                        <Input
                          {...register(`links.${index}.url`)}
                          placeholder="https://..."
                          type="url"
                          className="h-9 rounded-lg text-sm"
                        />
                      </div>
                    </Card>
                  ))}
                </div>
              )}
              {errors.links && (
                <p className="text-sm text-red-500">
                  {String(errors.links?.message || "")}
                </p>
              )}
            </div>

            {/* Expiry Date & Toggles - Grid */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="expiresAt"
                  className="text-sm font-medium dark:text-gray-200"
                >
                  <Calendar className="h-3.5 w-3.5 inline mr-1" />
                  Expiry Date{" "}
                  <span className="text-gray-400 font-normal text-xs">
                    (Optional)
                  </span>
                </Label>
                <Controller
                  control={control}
                  name="expiresAt"
                  render={({ field }) => (
                    <DualDateInput
                      id="expiresAt"
                      value={field.value || ""}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      min={new Date().toISOString().split("T")[0]}
                      inputClassName="h-10 rounded-lg"
                    />
                  )}
                />
              </div>

              <div className="space-y-3">
                {/* Pin Toggle */}
                <div className="flex items-center justify-between p-2 rounded-lg border dark:border-gray-800">
                  <Label
                    htmlFor="isPinned"
                    className="text-sm font-medium cursor-pointer"
                  >
                    📌 Pin Notice
                  </Label>
                  <Switch
                    id="isPinned"
                    checked={watchIsPinned}
                    onCheckedChange={(checked) => setValue("isPinned", checked)}
                  />
                </div>

                {/* Active Toggle */}
                <div className="flex items-center justify-between p-2 rounded-lg border dark:border-gray-800">
                  <Label
                    htmlFor="isActive"
                    className="text-sm font-medium cursor-pointer"
                  >
                    ✓ Active
                  </Label>
                  <Switch
                    id="isActive"
                    checked={watchIsActive}
                    onCheckedChange={(checked) => setValue("isActive", checked)}
                  />
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 rounded-lg font-semibold"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {isEditMode ? "Updating..." : "Creating..."}
                  </>
                ) : (
                  <>{isEditMode ? "Update Notice" : "Create Notice"}</>
                )}
              </Button>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default NoticeDrawer;
