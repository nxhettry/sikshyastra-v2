import { Group, Text } from "@mantine/core";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { SchoolBrandPanel } from "@/components/auth/SchoolBrandPanel";
import classes from "@/components/auth/SignIn.module.css";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { pageSession } from "@/lib/server/auth/page-session";
import { pageTenant } from "@/lib/server/core/tenant-route";
import { schoolBranding } from "@/lib/server/school/branding";
import { safeNextPath } from "@/lib/shared/auth";
import { isLocale } from "@/lib/shared/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.signIn");
  return { title: t("pageTitle") };
}

async function SignIn({ searchParams }: PageProps<"/school/login">) {
  const next = safeNextPath([(await searchParams).next].flat()[0]);
  const tenant = await pageTenant();
  if (tenant?.kind !== "school") notFound();
  if (await pageSession()) redirect(next);

  const [school, locale, t] = await Promise.all([schoolBranding(tenant.schoolId), getLocale(), getTranslations("auth.signIn")]);
  if (!school) notFound();

  return (
    <div className={classes.page}>
      <SchoolBrandPanel school={school} locale={isLocale(locale) ? locale : "en"} />
      <main className={classes.main}>
        <div className={classes.card}>
          <LoginForm next={next} />
        </div>
        <Group className={classes.footer}>
          <Text size="md">{t.rich("poweredBy", { b: (chunks) => <b>{chunks}</b> })}</Text>
          <LanguageToggle />
        </Group>
      </main>
    </div>
  );
}

export default function SchoolLoginPage(props: PageProps<"/school/login">) {
  return (
    <Suspense>
      <SignIn {...props} />
    </Suspense>
  );
}
