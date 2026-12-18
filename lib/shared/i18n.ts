export const LOCALES = ["en", "ne"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_COOKIE = "sk_locale";
export const DIGITS_COOKIE = "sk_digits";

export type DigitStyle = "latin" | "nepali";

export const isLocale = (value: unknown): value is Locale =>
  typeof value === "string" && (LOCALES as readonly string[]).includes(value);

export const isDigitStyle = (value: unknown): value is DigitStyle => value === "latin" || value === "nepali";

export interface UiPreferenceSources {
  /** The cookie set by the header toggle; wins when valid. */
  cookie?: string | null;
  /** The signed-in user's saved preference. */
  user?: string | null;
  /** The school's default language. */
  school?: string | null;
}

/** Cookie → user preference → school default → English. */
export const resolveLocale = ({ cookie, user, school }: UiPreferenceSources): Locale =>
  [cookie, user, school].find(isLocale) ?? DEFAULT_LOCALE;

/** Nepali digits follow the language unless the user chose otherwise. */
export const resolveDigitStyle = (locale: Locale, choice?: string | null): DigitStyle =>
  isDigitStyle(choice) ? choice : locale === "ne" ? "nepali" : "latin";
