"use client";

import { MantineProvider } from "@mantine/core";
import { QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { createQueryClient } from "@/lib/client/query-client";
import { UiPreferencesProvider } from "@/lib/client/ui-preferences";
import type { DigitStyle, Locale } from "@/lib/shared/i18n";
import { theme } from "./theme";

interface Props {
  locale: Locale;
  digits: DigitStyle;
  children: ReactNode;
}

export function ClientProviders({ locale, digits, children }: Props) {
  const [queryClient] = useState(createQueryClient);
  const preferences = useMemo(() => ({ locale, digits, nepaliDigits: digits === "nepali" }), [locale, digits]);

  // The root layout is shared with the static public site, so it cannot read the locale cookie.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <MantineProvider theme={theme} forceColorScheme="light">
      <QueryClientProvider client={queryClient}>
        <UiPreferencesProvider value={preferences}>{children}</UiPreferencesProvider>
      </QueryClientProvider>
    </MantineProvider>
  );
}
