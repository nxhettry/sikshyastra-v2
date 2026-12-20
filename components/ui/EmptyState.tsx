import { Stack, Text, ThemeIcon } from "@mantine/core";
import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  /** Dashed outline, for drop zones and empty sections inside a card. */
  bordered?: boolean;
}

export function EmptyState({ icon, title, description, action, bordered = false }: Props) {
  return (
    <Stack
      align="center"
      gap={6}
      py="xl"
      px="md"
      ta="center"
      style={bordered ? { border: "1px dashed var(--mantine-color-gray-3)", borderRadius: "var(--mantine-radius-lg)" } : undefined}
    >
      <ThemeIcon variant="light" color="navy" size={40} radius="md" aria-hidden>
        {icon}
      </ThemeIcon>
      <Text fw={600} mt={4}>
        {title}
      </Text>
      {description && (
        <Text size="sm" c="dimmed" maw={360}>
          {description}
        </Text>
      )}
      {action && <div style={{ marginTop: "var(--mantine-spacing-sm)" }}>{action}</div>}
    </Stack>
  );
}
