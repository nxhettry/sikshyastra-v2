"use client";

import { Button, Group } from "@mantine/core";
import { IconFilterOff } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { SearchInput } from "./SearchInput";

interface Props {
  search?: string;
  onSearch?: (value: string) => void;
  searchPlaceholder?: string;
  /** Selects, date ranges and other filters, in display order. */
  children?: ReactNode;
  /** Shows "Clear filters" when set and something is filtered. */
  onReset?: () => void;
  active?: boolean;
  /** Right side: export, column toggles… */
  actions?: ReactNode;
}

/** The row above a list: search, filters, reset, and list actions. */
export function FilterBar({ search, onSearch, searchPlaceholder, children, onReset, active = false, actions }: Props) {
  const t = useTranslations("ui.filter");
  return (
    <Group justify="space-between" gap="sm" mb="md" data-no-print>
      <Group gap="sm" wrap="wrap">
        {onSearch && <SearchInput value={search ?? ""} onSearch={onSearch} placeholder={searchPlaceholder} w={280} />}
        {children}
        {onReset && active && (
          <Button variant="subtle" color="gray" leftSection={<IconFilterOff size={16} />} onClick={onReset}>
            {t("reset")}
          </Button>
        )}
      </Group>
      {actions && <Group gap="sm">{actions}</Group>}
    </Group>
  );
}
