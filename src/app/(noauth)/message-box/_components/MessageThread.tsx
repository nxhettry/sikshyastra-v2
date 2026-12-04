"use client";

import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import type { AnonymousReply } from "@/service/anonymous-messages/api";
import { bsSuffix } from "@/lib/bs-format";

interface MessageThreadProps {
  /** The original message body. */
  message: string;
  messageCreatedAt: string;
  replies: AnonymousReply[];
  /**
   * Whose screen this renders on. "staff" sees its own replies aligned right;
   * "sender" sees the original message + its own follow-ups aligned right.
   */
  perspective: "staff" | "sender";
}

const fmt = (value: string) => {
  try {
    return format(parseISO(value), "MMM d, h:mm a");
  } catch {
    return "";
  }
};

function Bubble({
  body,
  time,
  author,
  mine,
}: {
  body: string;
  time: string;
  author: string;
  mine: boolean;
}) {
  return (
    <div className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start")}>
      <span className="text-[10px] font-medium text-gray-400 dark:text-gray-500 px-1">
        {author}
      </span>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words",
          mine
            ? "bg-black dark:bg-white text-white dark:text-black rounded-br-md"
            : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-bl-md"
        )}
      >
        {body}
      </div>
      <span className="text-[10px] text-gray-400 dark:text-gray-600 px-1">{fmt(time)}{bsSuffix(time)}</span>
    </div>
  );
}

export function MessageThread({
  message,
  messageCreatedAt,
  replies,
  perspective,
}: MessageThreadProps) {
  // The original message is "mine" for the sender, and "theirs" for staff.
  const originalMine = perspective === "sender";

  return (
    <div className="space-y-3">
      <Bubble
        body={message}
        time={messageCreatedAt}
        author={perspective === "staff" ? "Anonymous" : "You"}
        mine={originalMine}
      />
      {replies.map((reply) => {
        // A reply is "mine" when the viewer authored that side of the thread.
        const mine =
          perspective === "staff" ? reply.fromStaff : !reply.fromStaff;
        const author = reply.fromStaff
          ? perspective === "staff"
            ? "You (Principal)"
            : "Principal"
          : perspective === "staff"
          ? "Anonymous"
          : "You";
        return (
          <Bubble
            key={reply.id}
            body={reply.content}
            time={reply.createdAt}
            author={author}
            mine={mine}
          />
        );
      })}
    </div>
  );
}
