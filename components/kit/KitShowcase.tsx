"use client";

import { Box, Container, Grid, Stack } from "@mantine/core";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui";
import { ControlsSection, DatePickerSection } from "./controls";
import { FeeCollectionSection, NotificationsSection } from "./feedback";
import { BadgesSection, KitHeader, PaletteSection, TypographySection } from "./foundations";
import { FeeRegisterSection, LongListSection } from "./tables";

const MAIN = { base: 12, lg: 7 } as const;
const SIDE = { base: 12, lg: 5 } as const;

/** Screen 00 rebuilt from the real UI kit (dev only). */
export function KitShowcase() {
  const t = useTranslations("kit");
  return (
    <Box mih="100dvh">
      <KitHeader />
      <Container size={1440} px="xl" py="xl">
        <PageHeader title={t("title")} description={t("description")} />
        <Stack gap="lg">
          <Grid gap="lg">
            <Grid.Col span={MAIN}>
              <PaletteSection />
            </Grid.Col>
            <Grid.Col span={SIDE}>
              <TypographySection />
            </Grid.Col>
            <Grid.Col span={MAIN}>
              <ControlsSection />
            </Grid.Col>
            <Grid.Col span={SIDE}>
              <DatePickerSection />
            </Grid.Col>
            <Grid.Col span={MAIN}>
              <BadgesSection />
            </Grid.Col>
            <Grid.Col span={SIDE}>
              <FeeCollectionSection />
            </Grid.Col>
          </Grid>
          <FeeRegisterSection />
          <LongListSection />
          <NotificationsSection />
        </Stack>
      </Container>
    </Box>
  );
}
