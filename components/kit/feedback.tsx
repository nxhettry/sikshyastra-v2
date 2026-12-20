"use client";

import { Alert, Button, Group, Notification, SimpleGrid, Stack, Text } from "@mantine/core";
import { IconAlertCircle, IconBell, IconCheck, IconFileText, IconLock, IconUpload, IconWallet } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { EmptyState, Money, SectionCard, StatTile } from "@/components/ui";
import { formatMoney, toPaisa } from "@/lib/shared/money";

const TARGET = "150000.00";
const COLLECTED = "123456.00";
const OUTSTANDING = "26544.00";
/** Collected / target to one decimal, in integer paisa. */
const PERCENT = Number((toPaisa(COLLECTED) * 1000n) / toPaisa(TARGET)) / 10;

export function FeeCollectionSection() {
  const t = useTranslations("kit");
  return (
    <SectionCard title={t("feeCollection")} icon={<IconWallet size={18} />} aside={<Text size="xs" c="dimmed" className="mono">FY 2083/84</Text>}>
      <StatTile
        size="lg"
        label={t("collectedThisSemester")}
        value={<Money value={COLLECTED} />}
        progress={PERCENT}
        caption={t("target", { amount: formatMoney(TARGET) })}
        captionValue={`${PERCENT}%`}
        footer={
          <Group justify="space-between" mt="sm">
            <Text size="sm">{t("outstanding")}</Text>
            <Money value={OUTSTANDING} fw={600} />
          </Group>
        }
      />
    </SectionCard>
  );
}

export function NotificationsSection() {
  const t = useTranslations("kit");
  return (
    <SectionCard title={t("notifications")} icon={<IconBell size={18} />}>
      <Stack gap="md">
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          <Stack gap="sm">
            <Notification icon={<IconCheck size={16} />} color="green" title={t("paymentRecorded")} withBorder>
              {t("receiptReady", { number: "RC-2083-0142" })}
            </Notification>
            <Notification icon={<IconAlertCircle size={16} />} color="red" title={t("paymentFailed")} withBorder>
              {t("checkReference")}
            </Notification>
          </Stack>
          <EmptyState
            bordered
            icon={<IconFileText size={20} />}
            title={t("noDocuments")}
            description={t("uploadHint")}
            action={
              <Button variant="default" leftSection={<IconUpload size={16} />}>
                {t("upload")}
              </Button>
            }
          />
        </SimpleGrid>
        <Alert color="yellow" variant="light" icon={<IconLock size={18} />} title={t("readOnlyTitle")}>
          {t("readOnlyBody")}
        </Alert>
      </Stack>
    </SectionCard>
  );
}
