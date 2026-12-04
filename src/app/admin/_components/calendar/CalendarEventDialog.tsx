"use client";

import { useCallback, useEffect, useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { DualDateInput } from "@/components/DualDateInput";
import { useCreateCalendarEvent, useUpdateCalendarEvent } from "@/hooks/useCalendarEvents";
import type { ClassOption } from "@/hooks/useSelectOptions";
import { EVENT_TYPE_META } from "@/lib/calendar-events";
import { type DayKey } from "@/lib/calendar";
import { CALENDAR_EVENT_TYPES, type CalendarEvent, type CalendarEventInput } from "@/service/calendar/api";
import { CalendarEventFormSchema, type CalendarEventFormValues } from "@/service/calendar/schema";
import { ClassMultiSelect } from "../exam/ClassMultiSelect";

interface CalendarEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The event being edited, or null to add one. */
  event: CalendarEvent | null;
  /** Day the dialog opens on when adding. */
  defaultDay: DayKey;
  classOptions: ClassOption[];
}

const toFormValues = (event: CalendarEvent | null, day: DayKey): CalendarEventFormValues =>
  event
    ? {
        title: event.title,
        type: event.type,
        startDate: event.startDate,
        endDate: event.endDate,
        description: event.description,
        wholeSchool: event.classIds.length === 0,
        classIds: event.classIds,
      }
    : { title: "", type: "holiday", startDate: day, endDate: day, description: "", wholeSchool: true, classIds: [] };

const toInput = (values: CalendarEventFormValues): CalendarEventInput => ({
  title: values.title,
  type: values.type,
  startDate: values.startDate,
  endDate: values.endDate,
  description: values.description || undefined,
  classIds: values.wholeSchool ? [] : values.classIds,
});

export function CalendarEventDialog({ open, onOpenChange, event, defaultDay, classOptions }: CalendarEventDialogProps) {
  const createEvent = useCreateCalendarEvent();
  const updateEvent = useUpdateCalendarEvent();
  const isSaving = createEvent.isPending || updateEvent.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CalendarEventFormValues>({
    resolver: zodResolver(CalendarEventFormSchema),
    defaultValues: toFormValues(event, defaultDay),
  });

  useEffect(() => {
    if (open) reset(toFormValues(event, defaultDay));
  }, [open, event, defaultDay, reset]);

  const wholeSchool = useWatch({ control, name: "wholeSchool" });
  const startDate = useWatch({ control, name: "startDate" });

  const multiSelectOptions = useMemo(
    () => classOptions.map((option) => ({ id: option.id, className: option.label, sectionName: "" })),
    [classOptions],
  );

  const handleStartChange = useCallback(
    (value: string, onChange: (value: string) => void) => {
      onChange(value);
      // Keep single-day entry quick: moving the start past the end drags the end along.
      if (!getValues("endDate") || getValues("endDate") < value) setValue("endDate", value);
    },
    [getValues, setValue],
  );

  const { mutate: create } = createEvent;
  const { mutate: update } = updateEvent;
  const onSubmit = useCallback(
    (values: CalendarEventFormValues) => {
      const close = { onSuccess: () => onOpenChange(false) };
      if (event) update({ id: event.id, data: toInput(values) }, close);
      else create(toInput(values), close);
    },
    [event, create, update, onOpenChange],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{event ? "Edit calendar entry" : "Add to calendar"}</DialogTitle>
          <DialogDescription>
            Holidays are skipped in attendance and logbook compliance for the classes they apply to.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="calendar-title">Title</Label>
            <Input id="calendar-title" placeholder="e.g. Dashain vacation" {...register("title")} />
            {errors.title && <p className="text-xs text-red-600">{errors.title.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Type</Label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CALENDAR_EVENT_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {EVENT_TYPE_META[type].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>From</Label>
              <Controller
                control={control}
                name="startDate"
                render={({ field }) => (
                  <DualDateInput
                    value={field.value}
                    onChange={(value) => handleStartChange(value, field.onChange)}
                    allowClear={false}
                  />
                )}
              />
              {errors.startDate && <p className="text-xs text-red-600">{errors.startDate.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>To</Label>
              <Controller
                control={control}
                name="endDate"
                render={({ field }) => (
                  <DualDateInput value={field.value} onChange={field.onChange} min={startDate} allowClear={false} />
                )}
              />
              {errors.endDate && <p className="text-xs text-red-600">{errors.endDate.message}</p>}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-gray-200 p-3 dark:border-gray-700">
            <div>
              <Label htmlFor="calendar-whole-school">Whole school</Label>
              <p className="text-xs text-gray-500 dark:text-gray-400">Turn off to apply it to specific classes only.</p>
            </div>
            <Controller
              control={control}
              name="wholeSchool"
              render={({ field }) => (
                <Switch id="calendar-whole-school" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          {!wholeSchool && (
            <div className="space-y-1">
              <Controller
                control={control}
                name="classIds"
                render={({ field }) => (
                  <ClassMultiSelect
                    label="Classes"
                    options={multiSelectOptions}
                    selectedIds={field.value ?? []}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.classIds && <p className="text-xs text-red-600">{errors.classIds.message}</p>}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="calendar-description">Notes (optional)</Label>
            <Textarea id="calendar-description" rows={3} {...register("description")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {event ? "Save changes" : "Add"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
