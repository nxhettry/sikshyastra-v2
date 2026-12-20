"use client";

import { NumberInput, type NumberInputProps } from "@mantine/core";
import { memo, useCallback } from "react";

interface Props extends Omit<NumberInputProps, "value" | "onChange" | "decimalScale" | "thousandSeparator"> {
  /** Decimal string ("1234.50") or "" when empty: never a float. */
  value: string;
  onChange: (value: string) => void;
}

/** Rupee amount with lakh grouping (1,23,456.00), right-aligned, two decimals. */
export const MoneyInput = memo(function MoneyInput({ value, onChange, ...input }: Props) {
  const onValueChange = useCallback((next: number | string) => onChange(typeof next === "number" ? next.toFixed(2) : next), [onChange]);
  return (
    <NumberInput
      {...input}
      value={value}
      onChange={onValueChange}
      leftSection="Rs"
      decimalScale={2}
      fixedDecimalScale
      thousandSeparator=","
      thousandsGroupStyle="lakh"
      hideControls
      allowNegative={false}
      styles={{ input: { textAlign: "right", fontVariantNumeric: "tabular-nums" } }}
    />
  );
});
