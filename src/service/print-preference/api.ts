import { apiClient } from "@/lib/api/client";
import type { PaperSize, PrintKind, PrintOptions, Variant } from "@/lib/printing/types";

export type PrintPreference = {
  docKind: PrintKind;
  variant: Variant;
  paperSize: PaperSize;
  options: PrintOptions;
};

export type PrintPreferenceInput = { variant: Variant; paperSize: PaperSize; options: PrintOptions };

const DEFAULT_PREFERENCE = (docKind: PrintKind): PrintPreference => ({
  docKind,
  variant: "modern",
  paperSize: "A4",
  options: {},
});

export const printPreferenceApi = {
  // A missing row or an older backend that doesn't know this docKind yet
  // must fall back to the default instead of breaking the print dialog.
  get: async (docKind: PrintKind) => {
    try {
      return await apiClient.get<PrintPreference>(`/print-preference/${docKind}`);
    } catch {
      return DEFAULT_PREFERENCE(docKind);
    }
  },
  set: (docKind: PrintKind, data: PrintPreferenceInput) =>
    apiClient.put<PrintPreference>(`/print-preference/${docKind}`, data),
};
