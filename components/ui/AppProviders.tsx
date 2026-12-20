import "@mantine/core/styles.css";
import "./app.css";
import { NEPAL_TIME_ZONE } from "@sikshyastra/bs-calendar";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";
import { getUiPreferences } from "@/lib/server/i18n/preferences";
import { ClientProviders } from "./ClientProviders";

/** Request-time providers for the school and console hosts. Render inside `<Suspense>`. */
export async function AppProviders({ children }: { children: ReactNode }) {
  const [{ locale, digits }, messages] = await Promise.all([getUiPreferences(), getMessages()]);
  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone={NEPAL_TIME_ZONE}>
      <ClientProviders locale={locale} digits={digits}>
        {children}
      </ClientProviders>
    </NextIntlClientProvider>
  );
}
