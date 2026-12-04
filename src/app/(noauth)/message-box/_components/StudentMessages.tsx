"use client";

import { useCallback, useState } from "react";
import { Lock, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  useMyAnonymousMessages,
  useReplyToMessage,
  useSubmitAnonymousMessage,
} from "@/hooks/useAnonymousMessage";
import type { AnonymousMessage } from "@/service/anonymous-messages/api";
import { MessageThread } from "./MessageThread";
import { ReplyComposer } from "./ReplyComposer";

const MAX_CHARS = 1000;
const MIN_CHARS = 10;

function Composer() {
  const [text, setText] = useState("");
  const submit = useSubmitAnonymousMessage();

  const charCount = text.length;
  const isOverLimit = charCount > MAX_CHARS;
  const canSubmit = charCount >= MIN_CHARS && !isOverLimit && !submit.isPending;

  const handleSubmit = useCallback(() => {
    if (!canSubmit) return;
    submit.mutate(text.trim(), {
      onSuccess: () => {
        toast.success("Message sent anonymously");
        setText("");
      },
    });
  }, [canSubmit, submit, text]);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 rounded-2xl p-4">
        <Lock className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
        <p className="text-sm text-blue-700 dark:text-blue-300">
          Your message is anonymous to staff — the principal can read it and reply,
          but cannot see who sent it. For everyone&apos;s safety, messages are linked
          to your account and may only be traced if there is a serious safety concern.
        </p>
      </div>

      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 space-y-3">
        <Textarea
          placeholder="Share your thoughts, concerns, or feedback with the principal..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-h-[160px] resize-none border-0 p-0 focus-visible:ring-0 bg-transparent text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-600 text-sm"
        />
        <div className="flex items-center justify-between">
          <span className={`text-xs ${isOverLimit ? "text-red-500" : "text-gray-400 dark:text-gray-600"}`}>
            {charCount}/{MAX_CHARS}
          </span>
          {charCount < MIN_CHARS && charCount > 0 && (
            <span className="text-xs text-gray-400">At least {MIN_CHARS} characters required</span>
          )}
        </div>
      </div>

      <Button
        onClick={handleSubmit}
        disabled={!canSubmit}
        className="w-full h-12 rounded-xl gap-2 bg-black dark:bg-white text-white dark:text-black disabled:opacity-50"
      >
        {submit.isPending ? (
          <span className="flex items-center gap-2">
            <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Sending...
          </span>
        ) : (
          <>
            <Send className="h-4 w-4" />
            Send Anonymously
          </>
        )}
      </Button>
    </div>
  );
}

function MyThread({ message }: { message: AnonymousMessage }) {
  const reply = useReplyToMessage("mine");
  const handleReply = useCallback(
    (content: string) => reply.mutateAsync({ id: message.id, content }),
    [message.id, reply]
  );

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 space-y-4">
      <MessageThread
        message={message.content}
        messageCreatedAt={message.createdAt}
        replies={message.replies}
        perspective="sender"
      />
      <ReplyComposer
        onSend={handleReply}
        isPending={reply.isPending}
        placeholder="Add a follow-up..."
      />
    </div>
  );
}

export function StudentMessages() {
  const { data } = useMyAnonymousMessages();
  const messages = data?.items ?? [];

  return (
    <div className="space-y-6">
      <Composer />

      {messages.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
            Your messages
          </h3>
          {messages.map((message) => (
            <MyThread key={message.id} message={message} />
          ))}
        </div>
      )}
    </div>
  );
}
