"use client";

import { type ReactNode, createContext, useContext } from "react";
import type { DigitStyle, Locale } from "@/lib/shared/i18n";

export interface ClientUiPreferences {
  locale: Locale;
  digits: DigitStyle;
  nepaliDigits: boolean;
}

const UiPreferencesContext = createContext<ClientUiPreferences>({ locale: "en", digits: "latin", nepaliDigits: false });

export function UiPreferencesProvider({ value, children }: { value: ClientUiPreferences; children: ReactNode }) {
  return <UiPreferencesContext value={value}>{children}</UiPreferencesContext>;
}

/** Language and digit style resolved on the server for this request. */
export const useUiPreferences = (): ClientUiPreferences => useContext(UiPreferencesContext);
