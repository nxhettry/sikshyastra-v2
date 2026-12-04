"use client";

import { useCallback, useState } from "react";
import { FileSpreadsheet, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MonthStepper } from "@/components/calendar/MonthStepper";
import { SchoolCalendarGrid } from "@/components/calendar/SchoolCalendarGrid";
import { CalendarAgenda, EventTypeFilter } from "@/components/calendar/CalendarAgenda";
import { useDeleteCalendarEvent } from "@/hooks/useCalendarEvents";
import { usePermission } from "@/hooks/usePermission";
import { useSchoolCalendar } from "@/hooks/useSchoolCalendar";
import { useClassOptions } from "@/hooks/useSelectOptions";
import type { CalendarEvent } from "@/service/calendar/api";
import { CalendarEventDialog } from "./CalendarEventDialog";
import { CalendarImportDialog } from "./CalendarImportDialog";

export function SchoolCalendarView() {
  const calendar = useSchoolCalendar();
  const { period, today, activeDay } = calendar;
  const { options: classOptions, labelById } = useClassOptions();
  const { hasAny } = usePermission();
  const canManage = hasAny(["notices:manage"]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);

  const classLabel = useCallback((id: string) => labelById.get(id) ?? "Class", [labelById]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setDialogOpen(true);
  }, []);

  const openEdit = useCallback((event: CalendarEvent) => {
    setEditing(event);
    setDialogOpen(true);
  }, []);

  const openImport = useCallback(() => setImportOpen(true), []);

  const { mutate: removeEvent } = useDeleteCalendarEvent();
  const handleDelete = useCallback(
    (event: CalendarEvent) => {
      if (window.confirm(`Remove "${event.title}" from the calendar?`)) removeEvent(event.id);
    },
    [removeEvent],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">School Calendar</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Holidays, events and exam periods. Teachers, students and parents see this in the app.
          </p>
        </div>
        {canManage && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={openImport} className="gap-2">
              <FileSpreadsheet className="h-4 w-4" /> Import
            </Button>
            <Button onClick={openCreate} className="gap-2">
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        )}
      </div>

      <EventTypeFilter value={calendar.typeFilter} onChange={calendar.setTypeFilter} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="relative">
            <MonthStepper period={period} className="mb-3" />
            {calendar.isFetching && !calendar.isLoading && (
              <Loader2 className="absolute right-12 top-2 h-4 w-4 animate-spin text-gray-400" />
            )}
          </div>
          <SchoolCalendarGrid
            system={period.system}
            month={period.month}
            eventsByDay={calendar.eventsByDay}
            today={today}
            selectedDay={activeDay}
            onSelectDay={calendar.toggleDay}
          />
          {calendar.error && <p className="mt-3 text-sm text-red-600">{calendar.error.message}</p>}
        </Card>

        <CalendarAgenda
          events={calendar.agenda}
          system={period.system}
          monthLabel={period.label}
          activeDay={activeDay}
          onClearDay={calendar.clearDay}
          isLoading={calendar.isLoading}
          classLabel={classLabel}
          onEdit={canManage ? openEdit : undefined}
          onDelete={canManage ? handleDelete : undefined}
        />
      </div>

      {canManage && (
        <>
          <CalendarEventDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            event={editing}
            defaultDay={activeDay ?? (today >= period.range.from && today <= period.range.to ? today : period.range.from)}
            classOptions={classOptions}
          />
          <CalendarImportDialog open={importOpen} onOpenChange={setImportOpen} classOptions={classOptions} />
        </>
      )}
    </div>
  );
}
