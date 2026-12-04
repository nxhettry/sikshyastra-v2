"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { MonthStepper } from "@/components/calendar/MonthStepper";
import { SchoolCalendarGrid } from "@/components/calendar/SchoolCalendarGrid";
import { CalendarAgenda, EventTypeFilter } from "@/components/calendar/CalendarAgenda";
import { useAuth } from "@/hooks/useAuth";
import { useSchoolCalendar } from "@/hooks/useSchoolCalendar";
import { BottomNav } from "../_components/BottomNav";

const CARD = "rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900";

export default function SchoolCalendarPage() {
  const router = useRouter();
  const { user } = useAuth();
  const calendar = useSchoolCalendar();
  const { period, today, activeDay } = calendar;

  return (
    <div className="min-h-screen bg-gray-50/50 pb-28 font-sans dark:bg-gray-950">
      <header className="flex items-center gap-3 px-6 pt-12 pb-6">
        <button
          onClick={() => router.push("/")}
          aria-label="Back to home"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        >
          <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">School Calendar</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Holidays, events and exams</p>
        </div>
      </header>

      <main className="space-y-4 px-6">
        <EventTypeFilter value={calendar.typeFilter} onChange={calendar.setTypeFilter} />

        <div className={CARD}>
          <MonthStepper period={period} className="mb-2" />
          <SchoolCalendarGrid
            system={period.system}
            month={period.month}
            eventsByDay={calendar.eventsByDay}
            today={today}
            selectedDay={activeDay}
            onSelectDay={calendar.toggleDay}
          />
        </div>

        {calendar.error && <p className="text-sm text-red-600">{calendar.error.message}</p>}

        <CalendarAgenda
          events={calendar.agenda}
          system={period.system}
          monthLabel={period.label}
          activeDay={activeDay}
          onClearDay={calendar.clearDay}
          isLoading={calendar.isLoading}
        />
      </main>

      <BottomNav userRole={user?.role} />
    </div>
  );
}
