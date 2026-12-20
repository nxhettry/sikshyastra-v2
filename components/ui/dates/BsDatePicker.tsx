"use client";

import { Button, CloseButton, Group, Popover, SegmentedControl, Stack, Text, TextInput } from "@mantine/core";
import { IconCalendar } from "@tabler/icons-react";
import { type DayKey, dayKeyToBs, formatBsIn, todayKey } from "@sikshyastra/bs-calendar";
import { useTranslations } from "next-intl";
import { type ChangeEvent, type KeyboardEvent, type ReactNode, memo, useCallback, useMemo, useState } from "react";
import { useUiPreferences } from "@/lib/client/ui-preferences";
import { type DateEntryMode, formatAd, formatTypedDate, parseTypedDate } from "@/lib/shared/date-input";
import { BsCalendar, calendarKeyFor } from "./BsCalendar";

export interface BsDatePickerProps {
  value: DayKey | null;
  onChange: (day: DayKey | null) => void;
  label?: ReactNode;
  description?: ReactNode;
  /** A validation message from the form; wins over the picker's own "not a valid date". */
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  minDay?: DayKey;
  maxDay?: DayKey;
  /** Calendar typed dates are read in at first; the user can switch in the dropdown. */
  defaultMode?: DateEntryMode;
  name?: string;
}

const MODES: DateEntryMode[] = ["BS", "AD"];

const withinBounds = (day: DayKey, min?: DayKey, max?: DayKey) => (min === undefined || day >= min) && (max === undefined || day <= max);

/**
 * BS date field: pick from the BS calendar, or type `2083-09-03` (BS) or `2026-12-18` (AD).
 * The other calendar's date is shown muted beside the value.
 */
export const BsDatePicker = memo(function BsDatePicker({
  value,
  onChange,
  label,
  description,
  error,
  required = false,
  disabled = false,
  clearable = false,
  minDay,
  maxDay,
  defaultMode = "BS",
  name,
}: BsDatePickerProps) {
  const t = useTranslations("ui.date");
  const { locale, nepaliDigits } = useUiPreferences();
  const [opened, setOpened] = useState(false);
  const [mode, setMode] = useState<DateEntryMode>(defaultMode);
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  const shown = useMemo(() => {
    if (!value) return { main: "", other: "" };
    const bs = formatBsIn(dayKeyToBs(value), { locale, nepaliDigits });
    return mode === "BS" ? { main: bs, other: formatAd(value) } : { main: formatAd(value), other: bs };
  }, [value, mode, locale, nepaliDigits]);

  const modeOptions = useMemo(() => MODES.map((m) => ({ value: m, label: t(m === "BS" ? "bs" : "ad") })), [t]);
  const example = useMemo(() => formatTypedDate(todayKey(), mode), [mode]);

  const accept = useCallback(
    (day: DayKey | null) => {
      setDraft(null);
      setInvalid(false);
      if (day !== value) onChange(day);
    },
    [onChange, value],
  );

  const commit = useCallback(() => {
    if (draft === null) return;
    const text = draft.trim();
    if (!text) {
      if (!required) accept(null);
      else setInvalid(true);
      return;
    }
    const day = parseTypedDate(text, mode);
    if (day && withinBounds(day, minDay, maxDay)) accept(day);
    else setInvalid(true);
  }, [draft, mode, required, minDay, maxDay, accept]);

  const onFocus = useCallback(() => {
    setDraft((d) => d ?? (value ? formatTypedDate(value, mode) : ""));
    setOpened(true);
  }, [value, mode]);

  const onInput = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    setDraft(e.currentTarget.value);
    setInvalid(false);
  }, []);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
        setOpened(false);
      } else if (e.key === "Escape") {
        setDraft(null);
        setInvalid(false);
        setOpened(false);
      }
    },
    [commit],
  );

  const onPick = useCallback(
    (day: DayKey) => {
      accept(day);
      setOpened(false);
    },
    [accept],
  );

  const pickToday = useCallback(() => onPick(todayKey()), [onPick]);

  const onModeChange = useCallback(
    (next: string) => {
      const nextMode = next as DateEntryMode;
      setMode(nextMode);
      setInvalid(false);
      setDraft((d) => (d === null ? null : value ? formatTypedDate(value, nextMode) : d));
    },
    [value],
  );

  const clear = useCallback(() => accept(null), [accept]);

  const rightSection = clearable && value && !disabled ? <CloseButton size="sm" onClick={clear} aria-label={t("clear")} /> : null;

  return (
    <Popover opened={opened && !disabled} onChange={setOpened} position="bottom-start" trapFocus={false} returnFocus={false} width={320}>
      <Popover.Target>
        <TextInput
          name={name}
          label={label}
          description={description}
          required={required}
          disabled={disabled}
          error={error ?? (invalid ? t("invalid", { example }) : undefined)}
          placeholder={t("placeholder")}
          value={draft ?? shown.main}
          onChange={onInput}
          onFocus={onFocus}
          onBlur={commit}
          onClick={() => setOpened(true)}
          onKeyDown={onKeyDown}
          leftSection={<IconCalendar size={16} aria-hidden />}
          rightSection={rightSection}
          rightSectionPointerEvents={rightSection ? "all" : "none"}
          inputContainer={(input) => (
            <Group gap={0} wrap="nowrap" pos="relative">
              <div style={{ flex: 1 }}>{input}</div>
              {shown.other && draft === null && (
                <Text
                  size="xs"
                  c="dimmed"
                  pos="absolute"
                  right={rightSection ? 36 : 12}
                  top="50%"
                  className="tabular"
                  style={{ pointerEvents: "none", transform: "translateY(-50%)" }}
                >
                  {shown.other}
                </Text>
              )}
            </Group>
          )}
          autoComplete="off"
        />
      </Popover.Target>
      <Popover.Dropdown onMouseDown={(e) => e.preventDefault()}>
        <Stack gap="sm">
          <Group justify="space-between">
            <Group gap="xs">
              <Text size="xs" c="dimmed">
                {t("entryMode")}
              </Text>
              <SegmentedControl size="xs" data={modeOptions} value={mode} onChange={onModeChange} />
            </Group>
            <Button variant="subtle" size="compact-sm" onClick={pickToday}>
              {t("today")}
            </Button>
          </Group>
          <BsCalendar key={calendarKeyFor(value)} value={value} onSelect={onPick} minDay={minDay} maxDay={maxDay} />
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
});
