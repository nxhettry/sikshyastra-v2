import { Card, Group, Stack, Text, Title } from "@mantine/core";
import type { ReactNode } from "react";

interface Props {
  title: ReactNode;
  icon?: ReactNode;
  /** Muted text or controls on the right of the title. */
  aside?: ReactNode;
  description?: ReactNode;
  /** Remove body padding, for tables that run edge to edge. */
  flush?: boolean;
  children: ReactNode;
}

/** A titled white surface: the unit every page is built from. */
export function SectionCard({ title, icon, aside, description, flush = false, children }: Props) {
  return (
    <Card padding={0}>
      <Group justify="space-between" align="flex-start" wrap="nowrap" px="lg" pt="lg" pb={flush ? "md" : 0}>
        <Stack gap={2} miw={0}>
          <Group gap="xs" wrap="nowrap">
            {icon && (
              <Text component="span" c="navy.6" display="flex" aria-hidden>
                {icon}
              </Text>
            )}
            <Title order={2}>{title}</Title>
          </Group>
          {description && (
            <Text size="sm" c="dimmed">
              {description}
            </Text>
          )}
        </Stack>
        {aside}
      </Group>
      {flush ? children : <div style={{ padding: "var(--mantine-spacing-md) var(--mantine-spacing-lg) var(--mantine-spacing-lg)" }}>{children}</div>}
    </Card>
  );
}
