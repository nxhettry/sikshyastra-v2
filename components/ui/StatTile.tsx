import { Card, Group, Progress, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

interface Props {
  label: ReactNode;
  value: ReactNode;
  /** 0–100; shows a progress bar under the value. */
  progress?: number;
  /** Left and right captions under the bar, e.g. target and percentage. */
  caption?: ReactNode;
  captionValue?: ReactNode;
  /** Extra rows (label/value pairs) under the main figure. */
  footer?: ReactNode;
  size?: "md" | "lg";
}

/** A single key figure. Plain `Card` so it can sit in a grid or inside a SectionCard body. */
export function StatTile({ label, value, progress, caption, captionValue, footer, size = "md" }: Props) {
  const clamped = progress === undefined ? undefined : Math.min(100, Math.max(0, progress));
  return (
    <Card>
      <Stack gap="xs">
        <Text size="sm" c="dimmed">
          {label}
        </Text>
        <Text className="tabular" fw={650} fz={size === "lg" ? 32 : 24} lh={1.2}>
          {value}
        </Text>
        {clamped !== undefined && <Progress value={clamped} size="sm" radius="xl" color="navy" mt={4} aria-hidden />}
        {(caption || captionValue) && (
          <Group justify="space-between" gap="xs">
            <Text size="xs" c="dimmed">
              {caption}
            </Text>
            <Text size="sm" fw={600} c="navy.6" className="tabular">
              {captionValue}
            </Text>
          </Group>
        )}
        {footer}
      </Stack>
    </Card>
  );
}
