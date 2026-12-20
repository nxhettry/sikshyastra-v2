"use client";

import { Avatar, Box, Divider, Group, SimpleGrid, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { IconLetterA, IconPalette, IconSchool, IconTags } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { LanguageToggle, SectionCard, StatusBadge } from "@/components/ui";
import { gray, navy } from "@/components/ui/theme";
import { STATUS_KEYS } from "@/lib/shared/status";
import { SCHOOL, USER } from "./sample-data";

const SHADE_LABELS = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900"];

const STATUS_SWATCHES = [
  { name: "Green", fill: "#ECFDF3", text: "#067647" },
  { name: "Amber", fill: "#FFFAEB", text: "#93370D" },
  { name: "Red", fill: "#FEF3F2", text: "#B42318" },
  { name: "Blue", fill: "#EFF6FF", text: "#175CD3" },
];

function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <Stack gap={4}>
      <Box h={44} bg={color} style={{ borderRadius: 8, border: "1px solid var(--mantine-color-gray-2)" }} />
      <Text size="xs" fw={500}>
        {label}
      </Text>
      <Text size="xs" c="dimmed" className="mono">
        {color}
      </Text>
    </Stack>
  );
}

export function KitHeader() {
  const t = useTranslations("kit");
  return (
    <Group justify="space-between" px="xl" py="md" bg="white" style={{ borderBottom: "1px solid var(--mantine-color-gray-2)" }}>
      <Group gap="md">
        <Group gap="xs">
          <ThemeIcon size={36} radius="md" color="navy">
            <IconSchool size={20} />
          </ThemeIcon>
          <Text fw={700} size="xl" c="navy.6">
            Sikshyastra
          </Text>
        </Group>
        <Divider orientation="vertical" />
        <Text size="sm" c="dimmed" className="mono">
          {t("breadcrumb")}
        </Text>
      </Group>
      <Group gap="lg">
        <LanguageToggle />
        <Stack gap={0} align="flex-end">
          <Text size="sm" fw={600}>
            {SCHOOL.shortName}
          </Text>
          <Text size="xs" c="dimmed" className="mono">
            {SCHOOL.code}
          </Text>
        </Stack>
        <Group gap="xs">
          <Avatar color="navy" radius="xl">
            {USER.initials}
          </Avatar>
          <Stack gap={0}>
            <Text size="sm" fw={600}>
              {USER.name}
            </Text>
            <Text size="xs" c="dimmed">
              {USER.role}
            </Text>
          </Stack>
        </Group>
      </Group>
    </Group>
  );
}

export function PaletteSection() {
  const t = useTranslations("kit");
  return (
    <SectionCard title={t("colours")} icon={<IconPalette size={18} />}>
      <Stack gap="lg">
        {[
          { name: "Navy", shades: navy },
          { name: "Gray", shades: gray },
        ].map(({ name, shades }) => (
          <Stack key={name} gap="xs">
            <Text size="sm" fw={500}>
              {name}
            </Text>
            <SimpleGrid cols={{ base: 5, md: 10 }} spacing="xs">
              {shades.map((c, i) => (
                <Swatch key={c} color={c} label={SHADE_LABELS[i]!} />
              ))}
            </SimpleGrid>
          </Stack>
        ))}
        <Stack gap="xs">
          <Text size="sm" fw={500}>
            Status
          </Text>
          <SimpleGrid cols={{ base: 4, md: 8 }} spacing="xs">
            {STATUS_SWATCHES.flatMap((s) => [
              <Swatch key={s.fill} color={s.fill} label={s.name} />,
              <Swatch key={s.text} color={s.text} label={s.name} />,
            ])}
          </SimpleGrid>
        </Stack>
      </Stack>
    </SectionCard>
  );
}

const TYPE_SCALE = [
  { sample: "Students", spec: "28 / 36 · 650", label: "Page title", node: (s: string) => <Title order={1}>{s}</Title> },
  { sample: "Academic records", spec: "18 / 26 · 600", label: "Section title", node: (s: string) => <Title order={2}>{s}</Title> },
  { sample: "Diploma in Civil Engineering", spec: "14 / 20 · 400", label: "Body", node: (s: string) => <Text size="md">{s}</Text> },
  { sample: "Surveying II", spec: "13 / 19 · 400", label: "Table", node: (s: string) => <Text size="sm">{s}</Text> },
  { sample: "Academic session 2083/84", spec: "12 / 17 · 400", label: "Caption", node: (s: string) => <Text size="xs" c="dimmed">{s}</Text> },
  { sample: "DCE 3103", spec: "Geist Mono", label: "", node: (s: string) => <Text className="mono">{s}</Text> },
  { sample: "विद्यार्थी विवरण", spec: "Noto Sans Devanagari", label: "", node: (s: string) => <Text className="devanagari" size="lg">{s}</Text> },
];

export function TypographySection() {
  const t = useTranslations("kit");
  return (
    <SectionCard title={t("typography")} icon={<IconLetterA size={18} />} aside={<Text size="xs" c="dimmed" className="mono">Geist</Text>}>
      <Stack gap={0}>
        {TYPE_SCALE.map((row, i) => (
          <Group key={row.sample} justify="space-between" py="sm" style={i ? { borderTop: "1px solid var(--mantine-color-gray-2)" } : undefined}>
            {row.node(row.sample)}
            <Stack gap={0} align="flex-end">
              {row.label && (
                <Text size="xs" c="dimmed">
                  {row.label}
                </Text>
              )}
              <Text size="xs" c="dimmed" className="mono">
                {row.spec}
              </Text>
            </Stack>
          </Group>
        ))}
      </Stack>
    </SectionCard>
  );
}

export function BadgesSection() {
  const t = useTranslations("kit");
  return (
    <SectionCard title={t("badges")} icon={<IconTags size={18} />}>
      <Group gap="xs">
        {STATUS_KEYS.map((key) => (
          <StatusBadge key={key} status={key} />
        ))}
      </Group>
    </SectionCard>
  );
}
