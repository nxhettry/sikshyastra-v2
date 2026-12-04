"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useSyllabi } from "@/hooks/useSyllabus";
import {
  LogbookFormSchema,
  LogbookFormSchemaType,
} from "@/service/logbook/schema";
import {
  useCreateLogbookEntry,
  useUpdateLogbookEntry,
} from "@/hooks/useLogbook";

import { topicPath } from "@/lib/syllabus";
import { todayKey, type DayKey } from "@/lib/calendar/day-key";
import { bsSuffix } from "@/lib/bs-format";

const teachingMethodologies = [
  "Lecture Method",
  "Discussion Method",
  "Seminar Method",
  "Case Study Method",
  "Project-Based Learning",
  "Problem-Based Learning",
  "Lab/Practical Method",
  "Other",
];

const teachingMedia = [
  "Textbooks",
  "Handouts/Printed Notes",
  "Whiteboard/Chalkboard",
  "Projector and Slides",
  "Posters/Charts",
  "Models (Simple Physical Models)",
  "Radio/Audio Materials",
  "Videos (Basic Multimedia)",
  "Other",
];

export interface PeriodData {
  scheduleId?: string;
  classId?: { _id: string; name?: string } | string;
  sectionId?: { _id: string } | string;
  subjectId?: { _id: string; name?: string } | string;
  startTime?: string;
  endTime?: string;
  roomNumber?: string;
  hasLogEntry?: boolean;
}

/** A previously-submitted entry being edited/resubmitted (e.g. after rejection). */
export interface LogbookToEdit extends PeriodData {
  _id: string;
  unit: string;
  topic: string;
  description?: string;
  methodology: string;
  methodologyOther?: string;
  media: string;
  mediaOther?: string;
  duration: number;
}

interface LogbookDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  periodData?: PeriodData;
  /** When provided the drawer edits + resubmits this entry instead of creating. */
  logToEdit?: LogbookToEdit;
  /** Day the new entry is filed for (Nepali day, YYYY-MM-DD). Defaults to today. */
  sessionDate?: DayKey;
}

const resolveRefId = (
  value: { _id: string } | string | undefined
): string | undefined =>
  typeof value === "object" ? value._id : value;

const formatSessionDate = (day: DayKey) =>
  `${new Date(`${day}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  })}${bsSuffix(day)}`;

export function LogbookDrawer({
  open,
  onOpenChange,
  periodData,
  logToEdit,
  sessionDate,
}: LogbookDrawerProps) {
  const isEditMode = !!logToEdit;
  const entryDate = sessionDate ?? todayKey();
  const isBackdated = !isEditMode && entryDate !== todayKey();
  const source = logToEdit ?? periodData;
  const hasExistingLog = !isEditMode && (periodData?.hasLogEntry || false);

  const subjectId = resolveRefId(source?.subjectId);
  const classId = resolveRefId(source?.classId);

  const { data: syllabusData, isLoading: loadingSyllabus } = useSyllabi(
    subjectId,
    classId
  );

  const syllabus = useMemo(() => {
    if (!syllabusData?.syllabi || syllabusData.syllabi.length === 0) {
      return null;
    }
    return syllabusData.syllabi[0];
  }, [syllabusData]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<LogbookFormSchemaType>({
    resolver: zodResolver(LogbookFormSchema),
    defaultValues: {
      unit: "",
      topic: "",
      description: "",
      methodology: "",
      methodologyOther: "",
      media: "",
      mediaOther: "",
      duration: 60,
      topicCompleted: false,
    },
  });

  const [topicGroup, setTopicGroup] = useState<{unitId:string; subunitId:string} | null>(null);
  const watchUnit = watch("unit");
  const watchMethodology = watch("methodology");
  const watchMedia = watch("media");

  const selectedUnitData = useMemo(
    () => syllabus?.units?.find((unit) => unit.id === watchUnit),
    [syllabus?.units, watchUnit]
  );

  // When opening in edit mode, hydrate the form from the existing entry.
  useEffect(() => {
    if (open && logToEdit) {
      reset({
        unit: logToEdit.unit,
        topic: logToEdit.topic,
        description: logToEdit.description || "",
        methodology: logToEdit.methodology,
        methodologyOther: logToEdit.methodologyOther || "",
        media: logToEdit.media,
        mediaOther: logToEdit.mediaOther || "",
        duration: logToEdit.duration,
        topicCompleted: false,
      });
    }
  }, [open, logToEdit, reset]);

  const createLogbookEntryMutation = useCreateLogbookEntry();
  const updateLogbookEntryMutation = useUpdateLogbookEntry();
  const isSubmitting =
    createLogbookEntryMutation.isPending ||
    updateLogbookEntryMutation.isPending;

  const onSubmit = async (data: LogbookFormSchemaType) => {
    const unitLabel = selectedUnitData?.label || "";
    const topicLabel =
      selectedUnitData?.topics?.find((t) => t.id === data.topic)?.label || "";

    if (isEditMode && logToEdit) {
      // Resubmit a rejected entry — flips status back to Submitted for review.
      try {
        await updateLogbookEntryMutation.mutateAsync({
          id: logToEdit._id,
          data: {
            ...data,
            duration: Number(data.duration),
            unitLabel,
            topicLabel,
            status: "Submitted",
          },
        });
        toast.success("Logbook entry resubmitted");
        onOpenChange(false);
      } catch {
        toast.error("Failed to resubmit logbook entry");
      }
      return;
    }

    const logbookData = {
      ...data,
      duration: Number(data.duration),
      scheduleId: periodData?.scheduleId,
      classId: resolveRefId(periodData?.classId),
      sectionId: resolveRefId(periodData?.sectionId),
      subjectId: resolveRefId(periodData?.subjectId),
      sessionDate: entryDate,
      startTime: periodData?.startTime,
      endTime: periodData?.endTime,
      unitLabel,
      topicLabel,
      timestamp: new Date().toISOString(),
    };

    await createLogbookEntryMutation.mutateAsync(logbookData, {
      onSuccess: () => {
        reset();
        onOpenChange(false);
      },
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[90vh] rounded-t-4xl border-0 p-0 overflow-hidden dark:bg-gray-950"
      >
        <div className="h-full overflow-y-auto">
          <SheetHeader className="sticky top-0 bg-white dark:bg-gray-950 z-10 px-6 pt-6 pb-4 border-b dark:border-gray-800">
            <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-4"></div>
            <SheetTitle className="text-2xl font-bold dark:text-gray-100">
              {(typeof source?.classId === "object"
                ? source.classId.name
                : undefined) || "Class"}
              :{" "}
              {(typeof source?.subjectId === "object"
                ? source.subjectId.name
                : undefined) || "Subject"}
            </SheetTitle>
            <SheetDescription>
              {isEditMode ? "Edit and resubmit your entry" : "Log your teaching session"} •{" "}
              {!isEditMode && `${formatSessionDate(entryDate)} • `}
              {source?.startTime} - {source?.endTime} • Room{" "}
              {source?.roomNumber || "N/A"}
            </SheetDescription>
            {isBackdated && (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                You are filing this entry for a past date. It will be marked as a late entry.
              </p>
            )}
          </SheetHeader>

          {hasExistingLog ? (
            <div className="px-6 py-12 flex flex-col items-center justify-center text-center">
              <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
                <svg
                  className="h-8 w-8 text-green-600 dark:text-green-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Logbook Already Submitted
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm">
                You have already submitted a logbook entry for this class
                session.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="px-6 py-6 space-y-6"
            >
              {/* Unit Selection */}
              <div className="space-y-2">
                <Label
                  htmlFor="unit"
                  className="text-base font-semibold dark:text-gray-200"
                >
                  Unit <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={watchUnit}
                  onValueChange={(value) => {
                    setValue("unit", value);
                    setValue("topic", "");
                  }}
                  disabled={loadingSyllabus || !syllabus}
                >
                  <SelectTrigger className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
                    <SelectValue
                      placeholder={
                        loadingSyllabus
                          ? "Loading units..."
                          : syllabus
                          ? "Select a unit"
                          : "No syllabus available"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {loadingSyllabus ? (
                      <div className="flex items-center justify-center py-4">
                        <Loader2 className="h-4 w-4 animate-spin" />
                      </div>
                    ) : !syllabus ? (
                      <div className="px-4 py-2 text-sm text-gray-500">
                        No syllabus found for this subject
                      </div>
                    ) : (
                      syllabus.units?.map((unit) => (
                        <SelectItem key={unit.id} value={unit.id}>
                          {unit.section === "PRACTICAL" ? "Practical" : "Theory"} / {unit.label}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {errors.unit && (
                  <p className="text-sm text-red-500">{errors.unit.message}</p>
                )}
              </div>

              {selectedUnitData?.subunits?.length ? (
                <label className="block space-y-2 text-sm font-medium">Subunit
                  <select className="block w-full rounded-xl border p-3 bg-background" value={topicGroup?.unitId===watchUnit?topicGroup.subunitId:"__all__"}
                    onChange={e=>{setTopicGroup({unitId:watchUnit,subunitId:e.target.value});setValue("topic","");}}>
                    <option value="__all__">All subunits and direct topics</option>
                    <option value="">Direct topics</option>
                    {selectedUnitData.subunits.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </label>
              ) : null}
              {/* Topic Selection */}
              {selectedUnitData && (
                <div className="space-y-2">
                  <Label
                    htmlFor="topic"
                    className="text-base font-semibold dark:text-gray-200"
                  >
                    Topic <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={watch("topic")}
                    onValueChange={(value) => setValue("topic", value)}
                  >
                    <SelectTrigger className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
                      <SelectValue placeholder="Select a topic" />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedUnitData.topics.filter(topic => topicGroup?.unitId !== watchUnit || topicGroup.subunitId === "__all__" || (topic.subunitId || "") === topicGroup.subunitId).map((topic) => (
                        <SelectItem key={topic.id} value={topic.id}>
                          {topicPath(selectedUnitData, topic)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.topic && (
                    <p className="text-sm text-red-500">
                      {errors.topic.message}
                    </p>
                  )}
                </div>
              )}

              {/* Topic Completion Status */}
              {watch("topic") && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900">
                    <div className="flex-1">
                      <Label
                        htmlFor="topicCompleted"
                        className="text-base font-semibold dark:text-gray-200 cursor-pointer"
                      >
                        Mark Topic as Completed
                      </Label>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Did you finish teaching this topic in this session?
                      </p>
                    </div>
                    <Switch
                      id="topicCompleted"
                      checked={watch("topicCompleted")}
                      onCheckedChange={(checked) =>
                        setValue("topicCompleted", checked)
                      }
                    />
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="space-y-2">
                <Label
                  htmlFor="description"
                  className="text-base font-semibold dark:text-gray-200"
                >
                  Description <span className="text-gray-400"> (Optional)</span>
                </Label>
                <Textarea
                  id="description"
                  {...register("description")}
                  placeholder="Add any additional notes about this session..."
                  className="min-h-[100px] rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 resize-none"
                />
              </div>

              {/* Teaching Methodology */}
              <div className="space-y-2">
                <Label
                  htmlFor="methodology"
                  className="text-base font-semibold dark:text-gray-200"
                >
                  Teaching Methodology <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={watchMethodology}
                  onValueChange={(value) => {
                    setValue("methodology", value);
                    if (value !== "Other") {
                      setValue("methodologyOther", "");
                    }
                  }}
                >
                  <SelectTrigger className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
                    <SelectValue placeholder="Select teaching methodology" />
                  </SelectTrigger>
                  <SelectContent>
                    {teachingMethodologies.map((method) => (
                      <SelectItem key={method} value={method}>
                        {method}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.methodology && (
                  <p className="text-sm text-red-500">
                    {errors.methodology.message}
                  </p>
                )}
              </div>

              {/* Methodology Other */}
              {watchMethodology === "Other" && (
                <div className="space-y-2">
                  <Label
                    htmlFor="methodologyOther"
                    className="text-base font-semibold"
                  >
                    Specify Methodology <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="methodologyOther"
                    {...register("methodologyOther")}
                    placeholder="Enter your teaching methodology"
                    className="h-12 rounded-xl border-gray-200"
                  />
                  {errors.methodologyOther && (
                    <p className="text-sm text-red-500">
                      {errors.methodologyOther.message}
                    </p>
                  )}
                </div>
              )}

              {/* Teaching Media */}
              <div className="space-y-2">
                <Label
                  htmlFor="media"
                  className="text-base font-semibold dark:text-gray-200"
                >
                  Teaching Media <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={watchMedia}
                  onValueChange={(value) => {
                    setValue("media", value);
                    if (value !== "Other") {
                      setValue("mediaOther", "");
                    }
                  }}
                >
                  <SelectTrigger className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
                    <SelectValue placeholder="Select teaching media" />
                  </SelectTrigger>
                  <SelectContent>
                    {teachingMedia.map((media) => (
                      <SelectItem key={media} value={media}>
                        {media}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.media && (
                  <p className="text-sm text-red-500">{errors.media.message}</p>
                )}
              </div>

              {/* Media Other */}
              {watchMedia === "Other" && (
                <div className="space-y-2">
                  <Label
                    htmlFor="mediaOther"
                    className="text-base font-semibold dark:text-gray-200"
                  >
                    Specify Media <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="mediaOther"
                    {...register("mediaOther")}
                    placeholder="Enter your teaching media"
                    className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                  />
                  {errors.mediaOther && (
                    <p className="text-sm text-red-500">
                      {errors.mediaOther.message}
                    </p>
                  )}
                </div>
              )}

              {/* Duration */}
              <div className="space-y-2">
                <Label htmlFor="duration" className="text-base font-semibold">
                  Duration (minutes) <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="duration"
                  type="number"
                  {...register("duration", { valueAsNumber: true })}
                  placeholder="60"
                  className="h-12 rounded-xl border-gray-200"
                />
                {errors.duration && (
                  <p className="text-sm text-red-500">
                    {errors.duration.message}
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <div className="pt-4 pb-8">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-14 rounded-xl bg-black dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-100 text-white dark:text-black font-semibold text-base"
                >
                  {isSubmitting && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  {isEditMode ? "Resubmit Logbook Entry" : "Submit Logbook Entry"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
