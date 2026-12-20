"use client";

import { Text, type TextProps } from "@mantine/core";
import { memo } from "react";
import { useUiPreferences } from "@/lib/client/ui-preferences";
import { type MoneyFormatOptions, type MoneyInput, formatMoney, isNegativeMoney } from "@/lib/shared/money";

interface Props extends Omit<TextProps, "children">, Pick<MoneyFormatOptions, "symbol" | "decimals"> {
  value: MoneyInput;
  /** Negative amounts in red (default true). */
  colorNegative?: boolean;
}

/** "Rs 1,23,456.00", tabular, red with a minus when negative. */
export const Money = memo(function Money({ value, symbol, decimals, colorNegative = true, ...text }: Props) {
  const { nepaliDigits } = useUiPreferences();
  return (
    <Text component="span" inherit className="tabular" c={colorNegative && isNegativeMoney(value) ? "red.8" : undefined} {...text}>
      {formatMoney(value, { symbol, decimals, nepaliDigits })}
    </Text>
  );
});
