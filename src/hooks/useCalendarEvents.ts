import { useMemo } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { DayRange } from "@/lib/calendar";
import { buildHolidaySet, type HolidayScope } from "@/lib/calendar-events";
import { calendarApi, type CalendarEventInput } from "@/service/calendar/api";

const CALENDAR_KEY = "calendarEvents";
const EMPTY_HOLIDAYS: ReadonlySet<string> = new Set();

export const useCalendarEvents = (range: DayRange | null) =>
  useQuery({
    queryKey: [CALENDAR_KEY, range?.from, range?.to],
    queryFn: () => calendarApi.list(range!),
    enabled: !!range,
    staleTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });

/**
 * Holiday day keys in the range, for the classes in `scope` (see HolidayScope).
 * Pass a memoized `range` and class-id array so the set stays referentially stable.
 */
export const useHolidayKeys = (range: DayRange | null, scope: HolidayScope = "school") => {
  const { data } = useCalendarEvents(range);
  return useMemo(
    () => (data && range ? buildHolidaySet(data.events, range, scope) : EMPTY_HOLIDAYS),
    [data, range, scope],
  );
};

const useInvalidateCalendar = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: [CALENDAR_KEY] });
    // Holidays feed attendance figures and the logbook compliance report.
    queryClient.invalidateQueries({ queryKey: ["logbookAnalytics"] });
    queryClient.invalidateQueries({ queryKey: ["reports"] });
  };
};

export const useCreateCalendarEvent = () => {
  const invalidate = useInvalidateCalendar();
  return useMutation({
    mutationFn: (data: CalendarEventInput) => calendarApi.create(data),
    onSuccess: () => {
      invalidate();
      toast.success("Added to the calendar");
    },
    onError: (error: Error) => toast.error("Failed to add event", { description: error.message }),
  });
};

export const useUpdateCalendarEvent = () => {
  const invalidate = useInvalidateCalendar();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CalendarEventInput }) => calendarApi.update(id, data),
    onSuccess: () => {
      invalidate();
      toast.success("Event updated");
    },
    onError: (error: Error) => toast.error("Failed to update event", { description: error.message }),
  });
};

export const useDeleteCalendarEvent = () => {
  const invalidate = useInvalidateCalendar();
  return useMutation({
    mutationFn: (id: string) => calendarApi.delete(id),
    onSuccess: () => {
      invalidate();
      toast.success("Event removed");
    },
    onError: (error: Error) => toast.error("Failed to remove event", { description: error.message }),
  });
};

export const useImportCalendarEvents = () => {
  const invalidate = useInvalidateCalendar();
  return useMutation({
    mutationFn: (events: CalendarEventInput[]) => calendarApi.bulkCreate(events),
    onSuccess: ({ created }) => {
      invalidate();
      toast.success(`Imported ${created} ${created === 1 ? "event" : "events"}`);
    },
    onError: (error: Error) => toast.error("Import failed", { description: error.message }),
  });
};
