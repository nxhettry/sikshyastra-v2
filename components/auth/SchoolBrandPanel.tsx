import { Stack, Text, Title } from "@mantine/core";
import { IconBook, IconClipboardText, IconReceipt, IconShieldHalfFilled } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import type { Locale } from "@/lib/shared/i18n";
import type { SchoolBranding } from "@/lib/server/school/branding";
import classes from "./SignIn.module.css";

const FEATURES = [
  { key: "classes", Icon: IconBook },
  { key: "results", Icon: IconClipboardText },
  { key: "fees", Icon: IconReceipt },
] as const;

/** Left half of screen 01: the school's own identity on a quiet navy panel. */
export function SchoolBrandPanel({ school, locale }: { school: SchoolBranding; locale: Locale }) {
  const t = useTranslations("auth.brand");
  const name = locale === "ne" && school.nameNe ? school.nameNe : school.nameEn;
  const place = locale === "ne" ? school.placeNe ?? school.placeEn : school.placeEn;
  const affiliation = school.institutionType ? t(`affiliation.${school.institutionType}`) : null;

  return (
    <section className={classes.brand}>
      <Stack gap="xl" maw={480}>
        {school.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed storage URL
          <img src={school.logoUrl} alt="" className={classes.logo} />
        ) : (
          <IconShieldHalfFilled size={88} stroke={1.25} aria-hidden />
        )}
        <div>
          <Title order={2} className={classes.schoolName}>
            {name}
          </Title>
          {(place || affiliation) && (
            <Text className={classes.place}>{[place, affiliation].filter(Boolean).join(" · ")}</Text>
          )}
        </div>
        <div className={classes.rule} aria-hidden />
        <Stack component="ul" gap="lg" className={classes.features}>
          {FEATURES.map(({ key, Icon }) => (
            <li key={key}>
              <Icon size={26} stroke={1.5} aria-hidden />
              <span>{t(`features.${key}`)}</span>
            </li>
          ))}
        </Stack>
      </Stack>
    </section>
  );
}
