"use client";

import { Stack, Text } from "@mantine/core";
import { type DayKey, dayKeyToBs, formatBsIn } from "@sikshyastra/bs-calendar";
import { memo } from "react";
import { useUiPreferences } from "@/lib/client/ui-preferences";
import { formatAd } from "@/lib/shared/date-input";

interface Props {
  day: DayKey;
  /** Hide the muted AD line (e.g. in dense tables with an AD column elsewhere). */
  hideAd?: boolean;
  /** AD on the same line instead of below. */
  inline?: boolean;
}

/** "3 Poush 2083" with "Dec 18, 2026" small and muted: BS first, everywhere. */
export const BsDateText = memo(function BsDateText({ day, hideAd = false, inline = false }: Props) {
  const { locale, nepaliDigits } = useUiPreferences();
  const bs = formatBsIn(dayKeyToBs(day), { locale, nepaliDigits });
  if (hideAd) return <span className="tabular">{bs}</span>;
  const ad = (
    <Text component="span" size="xs" c="dimmed" className="tabular">
      {formatAd(day)}
    </Text>
  );
  return inline ? (
    <span className="tabular">
      {bs} {ad}
    </span>
  ) : (
    <Stack gap={0} component="span">
      <span className="tabular">{bs}</span>
      {ad}
    </Stack>
  );
});
