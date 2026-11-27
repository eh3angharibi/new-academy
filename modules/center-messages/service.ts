import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { logAdminChange } from "@/lib/audit";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { conflict, notFound, registerTableLabels } from "@/lib/errors";
import { fullName } from "@/lib/utils";
import { CENTRE_SIGNATURE, messageStatusOf, type MessageStatus } from "./kinds";
import type { MessageRow, MessageThreadDto, NewMessageValues, PostValues } from "./schema";

registerTableLabels({ center_messages: "پیام‌های رئیس مرکز", center_message_posts: "متن‌های پیام" });

const RESOURCE = "center_messages";

const listInclude = {
  author: { select: { firstName: true, lastName: true, mobile: true } },
  person: { select: { firstName: true, lastName: true } },
  posts: { select: { fromStaff: true, createdAt: true }, orderBy: { createdAt: "desc" } },
} as const satisfies Prisma.CenterMessageInclude;
type ListRow = Prisma.CenterMessageGetPayload<{ include: typeof listInclude }>;

const threadInclude = {
  ...listInclude,
  posts: {
    include: { author: { select: { firstName: true, lastName: true } } },
    orderBy: { createdAt: "asc" },
  },
} as const satisfies Prisma.CenterMessageInclude;
type ThreadRow = Prisma.CenterMessageGetPayload<{ include: typeof threadInclude }>;

const hasNewReply = (m: { authorSeenAt: Date | null; posts: { fromStaff: boolean; createdAt: Date }[] }) =>
  m.posts.some((p) => p.fromStaff && (!m.authorSeenAt || p.createdAt > m.authorSeenAt));

function toRow(m: ListRow | ThreadRow, view: "author" | "inbox"): MessageRow {
  const s = messageStatusOf(m.status);
  return {
    id: m.id,
    subject: m.subject,
    status: s.value,
    statusLabel: s.label,
    statusTone: s.tone,
    createdAt: m.createdAt.toISOString(),
    lastActivityAt: m.lastActivityAt.toISOString(),
    posts: m.posts.length,
    newReply: view === "author" && hasNewReply(m),
    sender:
      view === "inbox"
        ? {
            fullName: fullName(m.author),
            mobile: m.author.mobile,
            person: m.person ? fullName(m.person) : null,
          }
        : null,
  };
}

function toThread(m: ThreadRow, view: "author" | "inbox"): MessageThreadDto {
  return {
    ...toRow(m, view),
    closedAt: m.closedAt?.toISOString() ?? null,
    items: m.posts.map((p) => ({
      id: p.id,
      fromStaff: p.fromStaff,
      // The person sees the centre, not which staff member wrote (D-1705).
      author: p.fromStaff
        ? view === "inbox" && p.author
          ? fullName(p.author)
          : CENTRE_SIGNATURE
        : fullName(m.author),
      body: p.body,
      createdAt: p.createdAt.toISOString(),
    })),
  };
}

/** Audit entry without the message text (it may be personal). */
const audit = (actor: CurrentUser, id: string, summary: string, metadata?: Prisma.InputJsonValue) =>
  logAdminChange({ actor, action: "update", resource: RESOURCE, resourceId: id, summary, metadata });

// ─────────────── Author (personal panel): only rows with authorId = the signed-in account ───────────────

export async function myMessages(userId: string): Promise<MessageRow[]> {
  const rows = await db.centerMessage.findMany({
    where: { authorId: userId },
    include: listInclude,
    orderBy: { lastActivityAt: "desc" },
  });
  return rows.map((m) => toRow(m, "author"));
}

/** Opens one of the account's own threads and marks the centre's posts as seen. */
export async function openMyMessage(userId: string, id: string): Promise<MessageThreadDto | null> {
  const m = await db.centerMessage.findFirst({ where: { id, authorId: userId }, include: threadInclude });
  if (!m) return null;
  const dto = toThread(m, "author");
  if (dto.newReply) await db.centerMessage.update({ where: { id }, data: { authorSeenAt: new Date() } });
  return dto;
}

/** Threads with a centre post the author has not opened yet (home summary). */
export async function unreadMessageCount(userId: string): Promise<number> {
  const rows = await db.centerMessage.findMany({
    where: { authorId: userId, posts: { some: { fromStaff: true } } },
    select: {
      authorSeenAt: true,
      posts: { where: { fromStaff: true }, select: { fromStaff: true, createdAt: true } },
    },
  });
  return rows.filter(hasNewReply).length;
}

export async function sendMessage(user: CurrentUser, personId: string | null, v: NewMessageValues) {
  const now = new Date();
  const m = await db.centerMessage.create({
    data: {
      authorId: user.id,
      personId,
      subject: v.subject,
      lastActivityAt: now,
      authorSeenAt: now,
      posts: { create: { authorId: user.id, fromStaff: false, body: v.body } },
    },
  });
  await logAdminChange({
    actor: user,
    action: "create",
    resource: RESOURCE,
    resourceId: m.id,
    summary: "ثبت پیام برای رئیس مرکز",
  });
  return m.id;
}

/** Loads a thread of the account for a write, or 404 (someone else's id looks missing). */
async function ownOpenThread(userId: string, id: string) {
  const m = await db.centerMessage.findFirst({
    where: { id, authorId: userId },
    select: { id: true, status: true },
  });
  if (!m) throw notFound("پیام یافت نشد");
  if (m.status === "closed") throw conflict("این پیام بسته شده است؛ برای موضوع تازه پیام جدید بفرستید");
  return m;
}

/** A follow-up by the author: the thread goes back to «دریافت‌شده» for the centre. */
export async function addMyPost(user: CurrentUser, id: string, v: PostValues) {
  const m = await ownOpenThread(user.id, id);
  const now = new Date();
  await db.$transaction([
    db.centerMessagePost.create({
      data: { messageId: id, authorId: user.id, fromStaff: false, body: v.body },
    }),
    db.centerMessage.update({
      where: { id },
      data: {
        lastActivityAt: now,
        authorSeenAt: now,
        ...(m.status === "answered" ? { status: "received" } : {}),
        ...(v.close ? { status: "closed", closedAt: now } : {}),
      },
    }),
  ]);
  await audit(user, id, v.close ? "توضیح تکمیلی و بستن پیام توسط فرستنده" : "توضیح تکمیلی فرستنده", {
    from: m.status,
  });
}

export async function closeMyMessage(user: CurrentUser, id: string) {
  const m = await ownOpenThread(user.id, id);
  await db.centerMessage.update({ where: { id }, data: { status: "closed", closedAt: new Date() } });
  await audit(user, id, "بستن پیام توسط فرستنده", { status: { from: m.status, to: "closed" } });
}

// ─────────────── Inbox (admin.center_inbox) ───────────────

export async function inboxMessages(status?: string): Promise<MessageRow[]> {
  const rows = await db.centerMessage.findMany({
    where: status ? { status } : {},
    include: listInclude,
    orderBy: { lastActivityAt: "desc" },
  });
  return rows.map((m) => toRow(m, "inbox"));
}

export async function inboxThread(id: string): Promise<MessageThreadDto | null> {
  const m = await db.centerMessage.findUnique({ where: { id }, include: threadInclude });
  return m ? toThread(m, "inbox") : null;
}

/** Threads waiting for the centre (badge on the inbox). */
export const inboxOpenCount = () =>
  db.centerMessage.count({ where: { status: { in: ["received", "in_review"] } } });

export async function replyAsCentre(user: CurrentUser, id: string, v: PostValues) {
  const m = await db.centerMessage.findUnique({ where: { id }, select: { status: true } });
  if (!m) throw notFound("پیام یافت نشد");
  const now = new Date();
  const status: MessageStatus = v.close ? "closed" : "answered";
  await db.$transaction([
    db.centerMessagePost.create({
      data: { messageId: id, authorId: user.id, fromStaff: true, body: v.body },
    }),
    db.centerMessage.update({
      where: { id },
      data: { status, lastActivityAt: now, closedAt: v.close ? now : null },
    }),
  ]);
  await audit(user, id, v.close ? "پاسخ مرکز و بستن پیام" : "پاسخ مرکز", {
    status: { from: m.status, to: status },
  });
}

export async function setMessageStatus(user: CurrentUser, id: string, status: MessageStatus) {
  const m = await db.centerMessage.findUnique({ where: { id }, select: { status: true } });
  if (!m) throw notFound("پیام یافت نشد");
  if (m.status === status) return;
  await db.centerMessage.update({
    where: { id },
    data: { status, closedAt: status === "closed" ? new Date() : null },
  });
  await audit(user, id, `تغییر وضعیت پیام به «${messageStatusOf(status).label}»`, {
    status: { from: m.status, to: status },
  });
}
