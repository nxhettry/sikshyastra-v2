"use client";

import { CloseButton, TextInput, type TextInputProps } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { type ChangeEvent, memo, useCallback, useState } from "react";
import { useDebouncedCallback } from "@/lib/client/hooks/use-debounced-callback";

export const SEARCH_DEBOUNCE_MS = 300;

interface Props extends Omit<TextInputProps, "value" | "onChange" | "defaultValue"> {
  /** The committed search; the field shows it when it changes from outside (e.g. reset). */
  value: string;
  /** Called after typing pauses, never on every key. */
  onSearch: (value: string) => void;
  debounceMs?: number;
}

export const SearchInput = memo(function SearchInput({ value, onSearch, debounceMs = SEARCH_DEBOUNCE_MS, placeholder, ...input }: Props) {
  const t = useTranslations("ui.filter");
  const [draft, setDraft] = useState(value);
  const [committed, setCommitted] = useState(value);
  const debounced = useDebouncedCallback(onSearch, debounceMs);

  if (value !== committed) {
    setCommitted(value);
    if (value !== draft.trim()) setDraft(value);
  }

  const onChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setDraft(e.currentTarget.value);
      debounced(e.currentTarget.value.trim());
    },
    [debounced],
  );

  const clear = useCallback(() => {
    debounced.cancel();
    setDraft("");
    onSearch("");
  }, [debounced, onSearch]);

  return (
    <TextInput
      {...input}
      type="search"
      value={draft}
      onChange={onChange}
      placeholder={placeholder ?? t("search")}
      leftSection={<IconSearch size={16} aria-hidden />}
      rightSection={draft ? <CloseButton size="sm" onClick={clear} aria-label={t("reset")} /> : null}
    />
  );
});
