"use client";

import { useCallback, useState } from "react";
import { format, parseISO } from "date-fns";
import { ChevronDown, Inbox, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useAnonymousMessages,
  useMarkMessageRead,
  useReplyToMessage,
} from "@/hooks/useAnonymousMessage";
import type { AnonymousMessage } from "@/service/anonymous-messages/api";
import { MessageThread } from "./MessageThread";
import { bsSuffix } from "@/lib/bs-format";
import { ReplyComposer } from "./ReplyComposer";

function SkeletonList() {
  return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
      ))}
    </div>
  );
}

function MessageCard({ message }: { message: AnonymousMessage }) {
  const [expanded, setExpanded] = useState(false);
  const markRead = useMarkMessageRead();
  const reply = useReplyToMessage("inbox");

  const toggle = useCallback(() => {
    setExpanded((prev) => {
      const next = !prev;
      if (next && !message.isRead) markRead.mutate(message.id);
      return next;
    });
  }, [message.id, message.isRead, markRead]);

  const handleReply = useCallback(
    (content: string) => reply.mutateAsync({ id: message.id, content }),
    [message.id, reply]
  );

  const replyCount = message.replies.length;

  return (
    <div
      className={cn(
        "bg-white dark:bg-gray-900 border rounded-2xl overflow-hidden transition-colors",
        message.isRead
          ? "border-gray-200 dark:border-gray-800"
          : "border-blue-200 dark:border-blue-900"
      )}
    >
      <button
        onClick={toggle}
        className="w-full text-left p-4 flex items-start gap-3"
      >
        {!message.isRead && (
          <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-500 shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "text-sm text-gray-900 dark:text-gray-100 leading-snug",
              expanded ? "" : "line-clamp-2",
              !message.isRead && "font-semibold"
            )}
          >
            {message.content}
          </p>
          <div className="mt-1.5 flex items-center gap-3 text-[11px] text-gray-400 dark:text-gray-500">
            <span>{format(parseISO(message.createdAt), "MMM d, h:mm a")}{bsSuffix(message.createdAt)}</span>
            {replyCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="h-3 w-3" />
                {replyCount}
              </span>
            )}
          </div>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-gray-400 shrink-0 transition-transform",
            expanded && "rotate-180"
          )}
        />
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-gray-100 dark:border-gray-800 pt-4">
          {replyCount > 0 && (
            <MessageThread
              message={message.content}
              messageCreatedAt={message.createdAt}
              replies={message.replies}
              perspective="staff"
            />
          )}
          <ReplyComposer
            onSend={handleReply}
            isPending={reply.isPending}
            placeholder="Reply to this message..."
          />
        </div>
      )}
    </div>
  );
}

export function PrincipalInbox() {
  const { data, isLoading } = useAnonymousMessages();
  const messages = data?.items ?? [];

  if (isLoading && !data) return <SkeletonList />;

  if (messages.length === 0) {
    return (
      <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
        <Inbox className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-700" />
        <p className="text-gray-500 dark:text-gray-400 font-medium">No messages yet</p>
        <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">
          Anonymous messages from students and staff appear here
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {messages.map((message) => (
        <MessageCard key={message.id} message={message} />
      ))}
    </div>
  );
}
