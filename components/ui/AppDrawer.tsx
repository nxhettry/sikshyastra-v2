"use client";

import { Drawer, type DrawerProps, Group, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

interface Props extends Omit<DrawerProps, "title" | "children"> {
  title: ReactNode;
  description?: ReactNode;
  /** Sticky action row at the bottom: cancel + one primary action. */
  footer?: ReactNode;
  children: ReactNode;
}

/** Side panel for detail views and short forms, with a fixed footer for its actions. */
export function AppDrawer({ title, description, footer, children, ...drawer }: Props) {
  return (
    <Drawer
      {...drawer}
      title={
        <Stack gap={2}>
          <Text fw={600} size="lg">
            {title}
          </Text>
          {description && (
            <Text size="sm" c="dimmed">
              {description}
            </Text>
          )}
        </Stack>
      }
      styles={{
        content: { display: "flex", flexDirection: "column" },
        header: { borderBottom: "1px solid var(--mantine-color-gray-2)" },
        body: { display: "flex", flexDirection: "column", flex: 1, padding: 0, minHeight: 0 },
      }}
    >
      <div style={{ flex: 1, overflowY: "auto", padding: "var(--mantine-spacing-lg)" }}>{children}</div>
      {footer && (
        <Group justify="flex-end" gap="sm" p="md" style={{ borderTop: "1px solid var(--mantine-color-gray-2)" }}>
          {footer}
        </Group>
      )}
    </Drawer>
  );
}
