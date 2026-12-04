import { apiClient } from "@/lib/api/client";
import type { DayKey, DayRange } from "@/lib/calendar";

export const CALENDAR_EVENT_TYPES = ["holiday", "event", "exam", "other"] as const;
export type CalendarEventType = (typeof CALENDAR_EVENT_TYPES)[number];

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  type: CalendarEventType;
  startDate: DayKey;
  endDate: DayKey;
  /** Empty means the whole school. */
  classIds: string[];
  createdBy: { id: string; fullname: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEventsResponse {
  events: CalendarEvent[];
  total: number;
}

export interface CalendarEventInput {
  title: string;
  description?: string;
  type: CalendarEventType;
  startDate: DayKey;
  endDate: DayKey;
  classIds: string[];
}

export const calendarApi = {
  list: ({ from, to }: DayRange, type?: CalendarEventType) =>
    apiClient.get<CalendarEventsResponse>(
      `/calendar?${new URLSearchParams({ from, to, ...(type ? { type } : {}) }).toString()}`
    ),

  create: (data: CalendarEventInput) => apiClient.post<CalendarEvent>("/calendar", data),

  bulkCreate: (events: CalendarEventInput[]) =>
    apiClient.post<{ created: number }>("/calendar/bulk", { events }),

  update: (id: string, data: CalendarEventInput) => apiClient.put<CalendarEvent>(`/calendar/${id}`, data),

  delete: (id: string) => apiClient.delete(`/calendar/${id}`),
};
