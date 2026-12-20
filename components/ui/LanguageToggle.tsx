"use client";

import { SegmentedControl } from "@mantine/core";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { memo, useCallback, useTransition } from "react";
import { useUiPreferences } from "@/lib/client/ui-preferences";
import { LOCALE_COOKIE, isLocale } from "@/lib/shared/i18n";

const ONE_YEAR_S = 365 * 24 * 60 * 60;

const OPTIONS = [
  { value: "en", label: "EN" },
  { value: "ne", label: "ने" },
];

/** "EN | ने": stores the choice in the locale cookie and re-renders on the server. */
export const LanguageToggle = memo(function LanguageToggle() {
  const t = useTranslations("language");
  const { locale } = useUiPreferences();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const onChange = useCallback(
    (next: string) => {
      if (!isLocale(next) || next === locale) return;
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${ONE_YEAR_S}; samesite=lax`;
      startTransition(() => router.refresh());
    },
    [locale, router],
  );

  return <SegmentedControl size="xs" data={OPTIONS} value={locale} onChange={onChange} disabled={pending} aria-label={t("label")} />;
});
