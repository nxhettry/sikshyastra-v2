"use client";

import { useCallback, useState } from "react";
import { Send } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface ReplyComposerProps {
  onSend: (content: string) => Promise<unknown>;
  isPending: boolean;
  placeholder?: string;
}

const MAX_CHARS = 1000;

export function ReplyComposer({ onSend, isPending, placeholder }: ReplyComposerProps) {
  const [text, setText] = useState("");

  const trimmed = text.trim();
  const canSend = trimmed.length > 0 && trimmed.length <= MAX_CHARS && !isPending;

  const handleSend = useCallback(async () => {
    if (!canSend) return;
    await onSend(trimmed);
    setText("");
  }, [canSend, onSend, trimmed]);

  return (
    <div className="flex items-end gap-2">
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder ?? "Write a reply..."}
        rows={1}
        className="min-h-[44px] max-h-32 resize-none rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 text-sm"
      />
      <Button
        size="icon"
        onClick={handleSend}
        disabled={!canSend}
        className="h-11 w-11 shrink-0 rounded-xl bg-black dark:bg-white text-white dark:text-black disabled:opacity-40"
      >
        {isPending ? (
          <div className="h-4 w-4 border-2 border-white/30 dark:border-black/30 border-t-white dark:border-t-black rounded-full animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
