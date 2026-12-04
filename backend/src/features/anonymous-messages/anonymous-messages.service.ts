import prisma from "../../lib/prisma";

const db = prisma as any;

class AnonymousMessageService {
  async submit(content: string, senderId: string) {
    // senderId is persisted for accountability but never selected back into any
    // staff-facing response — see list().
    return db.anonymousMessage.create({
      data: { content: content.trim(), senderId },
      select: { id: true, createdAt: true },
    });
  }

  // Replies expose only content/side/timestamp — never the author identity, so
  // neither staff nor students can de-anonymize the other.
  private readonly replySelect = {
    id: true,
    content: true,
    fromStaff: true,
    createdAt: true,
  };

  async list(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      db.anonymousMessage.findMany({
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          content: true,
          isRead: true,
          createdAt: true,
          replies: {
            orderBy: { createdAt: "asc" },
            select: this.replySelect,
          },
        },
      }),
      db.anonymousMessage.count(),
    ]);
    return { items, total, page, limit };
  }

  // The sender's own thread list — scoped by senderId so a user only ever sees
  // the messages they authored, together with any staff replies.
  async listMine(senderId: string) {
    const items = await db.anonymousMessage.findMany({
      where: { senderId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        content: true,
        createdAt: true,
        replies: {
          orderBy: { createdAt: "asc" },
          select: this.replySelect,
        },
      },
    });
    return { items, total: items.length };
  }

  private async requireMessage(id: string) {
    const existing = await db.anonymousMessage.findUnique({
      where: { id },
      select: { id: true, senderId: true },
    });
    if (!existing) {
      const err = new Error("Message not found") as Error & { statusCode: number };
      err.statusCode = 404;
      throw err;
    }
    return existing as { id: string; senderId: string };
  }

  async addReply(messageId: string, content: string, authorId: string, fromStaff: boolean) {
    const message = await this.requireMessage(messageId);
    if (!fromStaff && message.senderId !== authorId) {
      const err = new Error("You can only reply to your own message") as Error & {
        statusCode: number;
      };
      err.statusCode = 403;
      throw err;
    }

    const reply = await db.anonymousMessageReply.create({
      data: { messageId, content: content.trim(), authorId, fromStaff },
      select: this.replySelect,
    });

    // A new staff reply re-opens the thread as unread for the inbox; a sender
    // follow-up marks it unread so staff notice the new question.
    await db.anonymousMessage.update({
      where: { id: messageId },
      data: { isRead: fromStaff },
    });

    return reply;
  }

  async markRead(id: string) {
    await this.requireMessage(id);
    return db.anonymousMessage.update({
      where: { id },
      data: { isRead: true },
      select: { id: true, isRead: true },
    });
  }
}

export const anonymousMessageService = new AnonymousMessageService();
