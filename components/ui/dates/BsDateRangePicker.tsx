"use client";

import { Button, CloseButton, Group, Popover, Stack, TextInput } from "@mantine/core";
import { IconCalendarEvent } from "@tabler/icons-react";
import {
  type DayKey,
  type DayRange,
  RANGE_PRESETS,
  type RangePreset,
  dayKeyToBs,
  formatBsIn,
  matchPreset,
  orderedRange,
  resolvePreset,
} from "@sikshyastra/bs-calendar";
import { useTranslations } from "next-intl";
import { type ReactNode, memo, useCallback, useMemo, useState } from "react";
import { useUiPreferences } from "@/lib/client/ui-preferences";
import { BsCalendar, calendarKeyFor } from "./BsCalendar";

export interface BsDateRangePickerProps {
  value: DayRange | null;
  onChange: (range: DayRange | null) => void;
  label?: ReactNode;
  placeholder?: string;
  presets?: readonly RangePreset[];
  clearable?: boolean;
  minDay?: DayKey;
  maxDay?: DayKey;
  disabled?: boolean;
  w?: number | string;
}

/** Report range filter: a preset, or two clicks on the BS calendar. */
export const BsDateRangePicker = memo(function BsDateRangePicker({
  value,
  onChange,
  label,
  placeholder,
  presets = RANGE_PRESETS,
  clearable = false,
  minDay,
  maxDay,
  disabled = false,
  w = 300,
}: BsDateRangePickerProps) {
  const t = useTranslations("ui.date");
  const { locale, nepaliDigits } = useUiPreferences();
  const [opened, setOpened] = useState(false);
  const [pendingFrom, setPendingFrom] = useState<DayKey | null>(null);

  const activePreset = useMemo(() => (value ? matchPreset(value, presets) : null), [value, presets]);

  const text = useMemo(() => {
    if (!value) return "";
    const fmt = (day: DayKey) => formatBsIn(dayKeyToBs(day), { locale, nepaliDigits });
    const span = value.from === value.to ? fmt(value.from) : `${fmt(value.from)} – ${fmt(value.to)}`;
    return activePreset ? `${t(`presets.${activePreset}`)} · ${span}` : span;
  }, [value, activePreset, locale, nepaliDigits, t]);

  const calendarRange = useMemo(() => (pendingFrom ? { from: pendingFrom, to: null } : value), [pendingFrom, value]);

  const close = useCallback(() => {
    setOpened(false);
    setPendingFrom(null);
  }, []);

  const onSelect = useCallback(
    (day: DayKey) => {
      if (!pendingFrom) {
        setPendingFrom(day);
        return;
      }
      onChange(orderedRange(pendingFrom, day));
      close();
    },
    [pendingFrom, onChange, close],
  );

  const onPreset = useCallback(
    (preset: RangePreset) => {
      onChange(resolvePreset(preset));
      close();
    },
    [onChange, close],
  );

  const clear = useCallback(() => onChange(null), [onChange]);
  const rightSection = clearable && value && !disabled ? <CloseButton size="sm" onClick={clear} aria-label={t("clear")} /> : null;

  return (
    <Popover opened={opened && !disabled} onChange={(o) => (o ? setOpened(true) : close())} position="bottom-start">
      <Popover.Target>
        <TextInput
          label={label}
          readOnly
          disabled={disabled}
          value={text}
          placeholder={placeholder ?? t("rangePlaceholder")}
          onClick={() => setOpened(true)}
          leftSection={<IconCalendarEvent size={16} aria-hidden />}
          rightSection={rightSection}
          rightSectionPointerEvents={rightSection ? "all" : "none"}
          w={w}
          styles={{ input: { cursor: "pointer" } }}
        />
      </Popover.Target>
      <Popover.Dropdown>
        <Group align="flex-start" gap="md" wrap="nowrap">
          <Stack gap={2} miw={120}>
            {presets.map((p) => (
              <Button
                key={p}
                variant={p === activePreset ? "light" : "subtle"}
                color={p === activePreset ? "navy" : "gray"}
                size="compact-sm"
                justify="flex-start"
                onClick={() => onPreset(p)}
              >
                {t(`presets.${p}`)}
              </Button>
            ))}
          </Stack>
          <div style={{ width: 300 }}>
            <BsCalendar key={calendarKeyFor(value?.from)} range={calendarRange} onSelect={onSelect} minDay={minDay} maxDay={maxDay} />
          </div>
        </Group>
      </Popover.Dropdown>
    </Popover>
  );
});
