import {
  addDays,
  type CalendarSystem,
  type DayKey,
  dayOfWeek,
  formatDate,
  monthOf,
  monthRange,
} from "@/lib/calendar";
import type { DevicePerson } from "@/service/attendance-device/api";

const NEPAL_TZ = "Asia/Kathmandu";
const HOUR_MS = 3_600_000;

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: NEPAL_TZ,
  hour: "2-digit",
  minute: "2-digit",
});

export const formatTime = (value: string | null) => (value ? timeFormatter.format(new Date(value)) : "—");

export const formatPunchDate = (system: CalendarSystem, value: string | null) => formatDate(system, value);

export const formatDateTime = (system: CalendarSystem, value: string | null) =>
  value ? `${formatPunchDate(system, value)} · ${formatTime(value)}` : "—";

/** Sunday that starts the week, as the Nepali school week does. */
export const weekStart = (date: DayKey) => addDays(date, -dayOfWeek(date));

/** First day of the month containing `date`, in the school's calendar. */
export const monthStart = (system: CalendarSystem, date: DayKey) => monthRange(system, monthOf(system, date)).from;

const VERIFY_LABELS: Record<number, string> = {
  0: "Password",
  1: "Fingerprint",
  2: "Card",
  15: "Face",
  25: "Palm",
};

export const verifyLabel = (code: number | null) =>
  code === null ? "—" : VERIFY_LABELS[code] ?? `Code ${code}`;

const PUNCH_STATE_LABELS: Record<string, string> = {
  in: "Check in",
  out: "Check out",
  break_out: "Break out",
  break_in: "Break in",
  ot_in: "Overtime in",
  ot_out: "Overtime out",
};

export const punchStateLabel = (state: string | null) => (state ? PUNCH_STATE_LABELS[state] ?? state : "—");

export const personPlace = (person: Pick<DevicePerson, "className" | "sectionName" | "departmentName" | "type" | "role">) => {
  if (person.type === "student") {
    return [person.className, person.sectionName].filter(Boolean).join(" · ") || "Student";
  }
  return person.departmentName ?? person.role;
};

export const isStale = (value: string | null, hours = 24) =>
  !value || Date.now() - new Date(value).getTime() > hours * HOUR_MS;

export const plural = (count: number, word: string, pluralWord = `${word}s`) =>
  `${count.toLocaleString()} ${count === 1 ? word : pluralWord}`;
