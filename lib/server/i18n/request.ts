import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { NEPAL_TIME_ZONE } from "@sikshyastra/bs-calendar";
import { LOCALE_COOKIE, resolveLocale } from "@/lib/shared/i18n";
import { loadMessages } from "./messages";

// The user and school defaults join the chain once sessions exist (4.x); until then cookie → English.
export default getRequestConfig(async () => {
  const locale = resolveLocale({ cookie: (await cookies()).get(LOCALE_COOKIE)?.value });
  return {
    locale,
    timeZone: NEPAL_TIME_ZONE,
    messages: await loadMessages(locale),
  };
});
