"use client";

import { ActionIcon, Button, Checkbox, Divider, Group, SegmentedControl, Select, SimpleGrid, Stack, Switch, Tabs, Text, TextInput } from "@mantine/core";
import { IconAdjustmentsHorizontal, IconCalendar, IconCopy, IconDeviceFloppy, IconEye, IconSearch, IconTrash } from "@tabler/icons-react";
import { type DayKey, type DayRange, dayKeyToBs, formatBsIn } from "@sikshyastra/bs-calendar";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { AppDrawer, BsCalendar, BsDatePicker, BsDateRangePicker, MoneyInput, SectionCard } from "@/components/ui";
import { useUiPreferences } from "@/lib/client/ui-preferences";
import { formatAd } from "@/lib/shared/date-input";

const BATCHES = ["DCE 2082 · Semester 3", "DCE 2081 · Semester 5", "DEE 2082 · Semester 3", "DCOM 2083 · Semester 1"];
const SAMPLE_DAY: DayKey = "2026-12-18";

export function ControlsSection() {
  const t = useTranslations("kit");
  const tc = useTranslations("common");
  const [amount, setAmount] = useState("123456.00");
  const [paidOn, setPaidOn] = useState<DayKey | null>(SAMPLE_DAY);
  const [method, setMethod] = useState("cash");
  const [drawer, setDrawer] = useState(false);
  const methods = useMemo(() => ["cash", "bank", "online"].map((m) => ({ value: m, label: t(m) })), [t]);

  return (
    <SectionCard title={t("controls")} icon={<IconAdjustmentsHorizontal size={18} />}>
      <Stack gap="md">
        <Group gap="sm">
          <Button leftSection={<IconDeviceFloppy size={16} />}>{t("saveChanges")}</Button>
          <Button variant="default">{tc("cancel")}</Button>
          <Button variant="subtle" leftSection={<IconEye size={16} />} onClick={() => setDrawer(true)}>
            {t("openDrawer")}
          </Button>
          <Button color="red.8" leftSection={<IconTrash size={16} />}>
            {tc("delete")}
          </Button>
          <ActionIcon variant="default" size="lg" aria-label={t("copy")}>
            <IconCopy size={16} />
          </ActionIcon>
        </Group>
        <Divider />
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" verticalSpacing="sm">
          <TextInput label={t("studentName")} defaultValue="Prakash Limbu" />
          <Select label={t("batch")} data={BATCHES} defaultValue={BATCHES[0]} allowDeselect={false} />
          <TextInput label={t("instructor")} defaultValue="Ramesh Yadav" leftSection={<IconSearch size={16} />} />
          <TextInput label={t("phone")} defaultValue="9800000000" leftSection={<Text size="sm">+977</Text>} leftSectionWidth={52} inputMode="tel" />
          <MoneyInput label={t("feeAmount")} value={amount} onChange={setAmount} />
          <BsDatePicker label={t("paymentDate")} value={paidOn} onChange={setPaidOn} clearable />
        </SimpleGrid>
        <Group justify="space-between">
          <Group gap="lg">
            <Checkbox label={t("verified")} defaultChecked />
            <Switch label={t("sendReceipt")} defaultChecked />
          </Group>
          <SegmentedControl data={methods} value={method} onChange={setMethod} />
        </Group>
        <Tabs defaultValue="overview">
          <Tabs.List>
            {["overview", "attendance", "fees", "results"].map((tab) => (
              <Tabs.Tab key={tab} value={tab}>
                {t(tab)}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          <Text size="sm" c="dimmed" pt="sm">
            DCE 2082 · Semester 3
          </Text>
        </Tabs>
      </Stack>
      <AppDrawer
        opened={drawer}
        onClose={() => setDrawer(false)}
        title={t("drawerTitle")}
        description="Prakash Limbu · DCE-82-001"
        footer={
          <>
            <Button variant="default" onClick={() => setDrawer(false)}>
              {tc("cancel")}
            </Button>
            <Button onClick={() => setDrawer(false)}>{t("saveChanges")}</Button>
          </>
        }
      >
        <Stack gap="sm">
          <TextInput label={t("studentName")} defaultValue="Prakash Limbu" />
          <BsDatePicker label={t("paymentDate")} value={paidOn} onChange={setPaidOn} />
        </Stack>
      </AppDrawer>
    </SectionCard>
  );
}

export function DatePickerSection() {
  const t = useTranslations("kit");
  const td = useTranslations("ui.date");
  const { locale, nepaliDigits } = useUiPreferences();
  const [day, setDay] = useState<DayKey>(SAMPLE_DAY);
  const [range, setRange] = useState<DayRange | null>(null);

  return (
    <SectionCard title={t("datePicker")} icon={<IconCalendar size={18} />} aside={<Text size="sm" c="navy.6" fw={500}>{td("today")}</Text>}>
      <Stack gap="md">
        <div style={{ border: "1px solid var(--mantine-color-gray-2)", borderRadius: 12, padding: 12 }}>
          <BsCalendar value={day} onSelect={setDay} />
        </div>
        <Group justify="space-between" align="flex-start">
          <Text size="sm" c="dimmed">
            {t("selectedDate")}
          </Text>
          <Stack gap={0} align="flex-end">
            <Text fw={600}>{formatBsIn(dayKeyToBs(day), { locale, nepaliDigits })}</Text>
            <Text size="xs" c="dimmed">
              {formatAd(day)}
            </Text>
          </Stack>
        </Group>
        <BsDateRangePicker label={t("dateRange")} value={range} onChange={setRange} clearable w="100%" />
      </Stack>
    </SectionCard>
  );
}
