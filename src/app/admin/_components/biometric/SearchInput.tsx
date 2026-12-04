"use client";

import { memo, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

/** Text input that reports changes 300 ms after typing stops. */
export const SearchInput = memo(function SearchInput({ value, onChange, placeholder, className }: SearchInputProps) {
  const [text, setText] = useState(value);
  const [syncedValue, setSyncedValue] = useState(value);
  if (value !== syncedValue) {
    setSyncedValue(value);
    setText(value);
  }

  const trimmed = text.trim();
  const debounced = useDebouncedValue(trimmed, 300);

  useEffect(() => {
    // Report only once typing has settled, so an outside reset isn't undone by a stale value.
    if (debounced === trimmed && debounced !== value) onChange(debounced);
  }, [debounced, trimmed, value, onChange]);

  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      <Input
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={placeholder}
        className="pl-9"
      />
    </div>
  );
});
