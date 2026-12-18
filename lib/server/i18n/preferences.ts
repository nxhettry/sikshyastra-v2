import "server-only";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { DIGITS_COOKIE, type DigitStyle, isLocale, DEFAULT_LOCALE, type Locale, resolveDigitStyle } from "@/lib/shared/i18n";

export interface UiPreferences {
  locale: Locale;
  digits: DigitStyle;
}

export const getUiPreferences = async (): Promise<UiPreferences> => {
  const current = await getLocale();
  const locale = isLocale(current) ? current : DEFAULT_LOCALE;
  return { locale, digits: resolveDigitStyle(locale, (await cookies()).get(DIGITS_COOKIE)?.value) };
};
