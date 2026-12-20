"use client";

import { ActionIcon, Text } from "@mantine/core";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import {
  BS_MAX_YEAR,
  BS_MIN_YEAR,
  type BsMonth,
  type DayKey,
  type DayRange,
  bsMonthGrid,
  dayKeyToBs,
  formatBsIn,
  nextBsMonth,
  previousBsMonth,
  todayKey,
} from "@sikshyastra/bs-calendar";
import { useTranslations } from "next-intl";
import { memo, useCallback, useMemo, useState } from "react";
import { useUiPreferences } from "@/lib/client/ui-preferences";
import { adSpanOfBsMonth, bsMonthTitle, digits, weekdayLabels } from "@/lib/shared/calendar-labels";
import classes from "./BsCalendar.module.css";

export interface BsCalendarProps {
  /** Single selected day. */
  value?: DayKey | null;
  /** Range highlight; `to` null while the second end is being picked. */
  range?: { from: DayKey; to: DayKey | null } | null;
  onSelect: (day: DayKey) => void;
  minDay?: DayKey;
  maxDay?: DayKey;
  /** Month shown first; defaults to the selection's month, else today's. */
  initialMonth?: BsMonth;
}

interface DayProps {
  day: DayKey;
  bsDay: number;
  adDay: number;
  selected: boolean;
  inRange: boolean;
  today: boolean;
  disabled: boolean;
  nepaliDigits: boolean;
  label: string;
  onSelect: (day: DayKey) => void;
}

const CalendarDay = memo(function CalendarDay({ day, bsDay, adDay, selected, inRange, today, disabled, nepaliDigits, label, onSelect }: DayProps) {
  const className = [classes.day, today && classes.today, inRange && classes.inRange, selected && classes.selected, disabled && classes.disabled]
    .filter(Boolean)
    .join(" ");
  return (
    <button type="button" className={className} onClick={() => onSelect(day)} disabled={disabled} aria-pressed={selected} aria-label={label}>
      <span className={classes.bs}>{digits(bsDay, nepaliDigits)}</span>
      <span className={classes.ad}>{adDay}</span>
    </button>
  );
});

const monthOf = (key: DayKey): BsMonth => {
  const { year, month } = dayKeyToBs(key);
  return { year, month };
};

const isFirstMonth = ({ year, month }: BsMonth) => year === BS_MIN_YEAR && month === 1;
const isLastMonth = ({ year, month }: BsMonth) => year === BS_MAX_YEAR && month === 12;

const rangeBounds = (range: BsCalendarProps["range"]): DayRange | null => {
  if (!range?.to) return null;
  return range.from <= range.to ? { from: range.from, to: range.to } : { from: range.to, to: range.from };
};

export const BsCalendar = memo(function BsCalendar({ value, range, onSelect, minDay, maxDay, initialMonth }: BsCalendarProps) {
  const t = useTranslations("ui.date");
  const { locale, nepaliDigits } = useUiPreferences();
  const [today] = useState(todayKey);
  const [month, setMonth] = useState<BsMonth>(() => initialMonth ?? monthOf(value ?? range?.from ?? today));

  const weeks = useMemo(() => bsMonthGrid(month.year, month.month), [month]);
  const weekdays = weekdayLabels(locale);
  const bounds = useMemo(() => rangeBounds(range), [range]);

  const previous = useCallback(() => setMonth((m) => (isFirstMonth(m) ? m : previousBsMonth(m.year, m.month))), []);
  const next = useCallback(() => setMonth((m) => (isLastMonth(m) ? m : nextBsMonth(m.year, m.month))), []);

  return (
    <div className={classes.calendar}>
      <div className={classes.head}>
        <ActionIcon variant="subtle" color="gray" onClick={previous} disabled={isFirstMonth(month)} aria-label={t("previousMonth")}>
          <IconChevronLeft size={18} />
        </ActionIcon>
        <div aria-live="polite">
          <Text fw={600}>{bsMonthTitle(month, locale, nepaliDigits)}</Text>
          <Text size="xs" c="dimmed">
            {adSpanOfBsMonth(month)}
          </Text>
        </div>
        <ActionIcon variant="subtle" color="gray" onClick={next} disabled={isLastMonth(month)} aria-label={t("nextMonth")}>
          <IconChevronRight size={18} />
        </ActionIcon>
      </div>
      <div className={classes.grid}>
        {weekdays.map((w) => (
          <div key={w} className={classes.weekday} aria-hidden>
            {w}
          </div>
        ))}
        {weeks.flat().map((cell, i) => {
          if (!cell) return <div key={`blank-${i}`} aria-hidden />;
          const isEnd = cell.key === value || cell.key === range?.from || cell.key === range?.to;
          return (
            <CalendarDay
              key={cell.key}
              day={cell.key}
              bsDay={cell.bsDay}
              adDay={cell.adDay}
              selected={isEnd}
              inRange={bounds !== null && cell.key > bounds.from && cell.key < bounds.to}
              today={cell.key === today}
              disabled={(minDay !== undefined && cell.key < minDay) || (maxDay !== undefined && cell.key > maxDay)}
              nepaliDigits={nepaliDigits}
              label={formatBsIn(dayKeyToBs(cell.key), { locale, nepaliDigits })}
              onSelect={onSelect}
            />
          );
        })}
      </div>
    </div>
  );
});

/** Jump the shown month when the selection moves outside it (e.g. a typed date). */
export const calendarKeyFor = (day: DayKey | null | undefined): string => {
  if (!day) return "none";
  const { year, month } = dayKeyToBs(day);
  return `${year}-${month}`;
};
