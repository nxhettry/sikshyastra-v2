import type { RowData } from "@tanstack/react-table";

declare module "@tanstack/react-table" {
  // TanStack requires these exact type parameters on the augmentation.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Numbers and money: "right". */
    align?: "left" | "center" | "right";
    /** Codes and IDs in Geist Mono. */
    mono?: boolean;
    /** Fixed width in px; other columns share the rest. */
    width?: number;
  }
}

export {};
