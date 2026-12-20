import { Container, Group, Stack, Text, Title } from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { requirePageSession } from "@/lib/server/auth/page-session";
import { HOME_PATH } from "@/lib/shared/auth";

/** Placeholder home until the app shell (2.7) and dashboards (9.6) exist. */
async function Welcome() {
  const session = await requirePageSession(HOME_PATH);
  const [t, tAuth, locale] = await Promise.all([getTranslations("app"), getTranslations("auth"), getLocale()]);
  const name = locale === "ne" && session.user.nameNe ? session.user.nameNe : session.user.nameEn;
  return (
    <Stack gap="md">
      <Title order={1}>{t("name")}</Title>
      <Text c="dimmed">{t("underConstruction")}</Text>
      <Group justify="space-between">
        <Text fw={500}>{tAuth("signedInAs", { name })}</Text>
        <SignOutButton />
      </Group>
    </Stack>
  );
}

export default function SchoolHomePage() {
  return (
    <Container size="sm" py={64}>
      <Suspense>
        <Welcome />
      </Suspense>
    </Container>
  );
}
