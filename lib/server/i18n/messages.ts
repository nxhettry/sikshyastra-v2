import "server-only";
import type { AbstractIntlMessages } from "next-intl";
import en from "@/messages/en.json";
import type { Locale } from "@/lib/shared/i18n";

type Messages = AbstractIntlMessages;

const isGroup = (value: unknown): value is Messages => typeof value === "object" && value !== null;

/** `override` on top of `base`, so any key missing from a translation falls back to English. */
export const mergeMessages = (base: Messages, override: Messages): Messages => {
  const merged: Messages = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const current = merged[key];
    merged[key] = isGroup(current) && isGroup(value) ? mergeMessages(current, value) : value;
  }
  return merged;
};

let nepali: Messages | undefined;

export const loadMessages = async (locale: Locale): Promise<Messages> => {
  if (locale === "en") return en;
  nepali ??= mergeMessages(en, (await import("@/messages/ne.json")).default);
  return nepali;
};
