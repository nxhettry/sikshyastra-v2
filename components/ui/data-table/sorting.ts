import type { Row } from "@tanstack/react-table";
import { toPaisa } from "@/lib/shared/money";

/** Client-side sort for decimal-string money columns (string sort would put "9" after "10000"). */
export const moneySortingFn = <T>(a: Row<T>, b: Row<T>, columnId: string): number => {
  const diff = toPaisa(a.getValue<string>(columnId)) - toPaisa(b.getValue<string>(columnId));
  return diff === 0n ? 0 : diff < 0n ? -1 : 1;
};
