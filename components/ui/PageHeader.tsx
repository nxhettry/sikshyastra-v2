import { Group, Stack, Text, Title } from "@mantine/core";
import type { ReactNode } from "react";

interface Props {
  title: ReactNode;
  description?: ReactNode;
  /** Right-aligned actions: at most one primary button. */
  actions?: ReactNode;
  /** Tabs or other navigation rendered under the header. */
  tabs?: ReactNode;
}

/** The same header on every page: title, one muted line, actions, optional tabs. */
export function PageHeader({ title, description, actions, tabs }: Props) {
  return (
    <Stack gap="md" mb="lg">
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="lg">
        <Stack gap={4} miw={0}>
          <Title order={1}>{title}</Title>
          {description && (
            <Text c="dimmed" size="md">
              {description}
            </Text>
          )}
        </Stack>
        {actions && (
          <Group gap="sm" wrap="nowrap" data-no-print>
            {actions}
          </Group>
        )}
      </Group>
      {tabs}
    </Stack>
  );
}
