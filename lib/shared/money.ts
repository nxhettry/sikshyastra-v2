import { toNepaliDigits } from "@sikshyastra/bs-calendar";

/**
 * Money for display and client-side totals. Amounts travel as decimal strings ("1234.50", the JSON
 * form of `numeric(14,2)`) and are summed as integer paisa, never as floats.
 */

export type MoneyInput = string | bigint | { toFixed(digits: number): string };

const MONEY = /^(-)?(\d+)(?:\.(\d{1,2}))?$/;

/** Integer paisa from a decimal amount; throws on anything that is not a 2-decimal number. */
export const toPaisa = (value: MoneyInput): bigint => {
  if (typeof value === "bigint") return value * 100n;
  const text = typeof value === "string" ? value.trim() : value.toFixed(2);
  const match = MONEY.exec(text);
  if (!match) throw new RangeError(`Not a money amount: ${text}`);
  const [, minus, whole, fraction = ""] = match;
  const paisa = BigInt(whole!) * 100n + BigInt(fraction.padEnd(2, "0"));
  return minus ? -paisa : paisa;
};

/** "1234.50" from paisa, the form the API accepts. */
export const fromPaisa = (paisa: bigint): string => {
  const sign = paisa < 0n ? "-" : "";
  const abs = paisa < 0n ? -paisa : paisa;
  return `${sign}${abs / 100n}.${String(abs % 100n).padStart(2, "0")}`;
};

export const sumMoney = (values: readonly MoneyInput[]): string => fromPaisa(values.reduce<bigint>((s, v) => s + toPaisa(v), 0n));

/** Indian/Nepali grouping: last three digits, then pairs (1,23,45,678). */
export const groupLakh = (digits: string): string => {
  if (digits.length <= 3) return digits;
  const head = digits.slice(0, -3);
  return `${head.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${digits.slice(-3)}`;
};

export interface MoneyFormatOptions {
  /** Prefix "Rs " (default true). */
  symbol?: boolean;
  /** Keep the paisa (default true). */
  decimals?: boolean;
  nepaliDigits?: boolean;
}

/** "Rs 1,23,456.00"; negatives as "−Rs 1,000.00" (true minus sign). */
export const formatMoney = (value: MoneyInput, { symbol = true, decimals = true, nepaliDigits = false }: MoneyFormatOptions = {}): string => {
  const paisa = toPaisa(value);
  const abs = paisa < 0n ? -paisa : paisa;
  const whole = groupLakh(String(abs / 100n));
  const text = decimals ? `${whole}.${String(abs % 100n).padStart(2, "0")}` : whole;
  const signed = `${paisa < 0n ? "−" : ""}${symbol ? "Rs " : ""}${text}`;
  return nepaliDigits ? toNepaliDigits(signed) : signed;
};

export const isNegativeMoney = (value: MoneyInput): boolean => toPaisa(value) < 0n;
