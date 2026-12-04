import { bsSuffix } from "@/lib/bs-format";

export const formatHours = (minutes: number) => {
  const hours = minutes / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} h`;
};

export const formatPct = (value: number | null) => (value == null ? "—" : `${value}%`);

export const shareOf = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;

export const formatDay = (key: string) =>
  new Date(`${key}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const ROLE_NAMES: Record<string, string> = { viceprincipal: "Vice principal" };

export const formatRole = (role: string) => {
  const key = role.toLowerCase();
  return ROLE_NAMES[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
};

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

export const formatDayLong = (key: string) =>
  `${new Date(`${key}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  })}${bsSuffix(key)}`;
