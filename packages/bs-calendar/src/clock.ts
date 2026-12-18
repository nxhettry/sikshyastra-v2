import { type DayKey, dayKeyToUtcMs, NPT_OFFSET_MS, utcMsToDayKey } from "./day-key";

export const MINUTES_PER_DAY = 24 * 60;

export interface NepalClock {
  /** The Nepal day. */
  day: DayKey;
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
  /** Minutes since Nepal midnight, 0 … 1439. */
  minute: number;
}

/** Nepal wall-clock reading of an instant. */
export const nepalClock = (at: Date): NepalClock => {
  const local = new Date(at.getTime() + NPT_OFFSET_MS);
  return {
    day: utcMsToDayKey(local.getTime()),
    weekday: local.getUTCDay(),
    minute: local.getUTCHours() * 60 + local.getUTCMinutes(),
  };
};

/** The instant of a Nepal wall-clock time: `minute` minutes after 00:00 NPT on `day`. */
export const nepalInstant = (day: DayKey, minute: number): Date => {
  if (!Number.isInteger(minute) || minute < 0 || minute >= MINUTES_PER_DAY) {
    throw new RangeError(`minute must be within the day: ${minute}`);
  }
  return new Date(dayKeyToUtcMs(day) - NPT_OFFSET_MS + minute * 60_000);
};

/** `HH:MM` → minutes since midnight, or null. */
export const parseClockTime = (value: string): number | null => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** Minutes since midnight → `HH:MM`. */
export const formatClockTime = (minute: number): string =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
