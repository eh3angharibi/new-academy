import "server-only";
import { requireAccess } from "@/lib/access";
import { created, handle, ok, parseBody, parseQuery } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { z } from "@/lib/zod";
import { idParam } from "@/modules/viewer/context";
import { ownPersonId } from "@/modules/person-accounts/service";
import { MESSAGE_STATUS_VALUES } from "./kinds";
import { newMessageSchema, postSchema, statusSchema } from "./schema";
import {
  addMyPost,
  closeMyMessage,
  inboxMessages,
  myMessages,
  replyAsCentre,
  sendMessage,
  setMessageStatus,
} from "./service";

type Ctx = { params: Promise<{ id: string }> };
const viewerRule = { permission: "viewer.contact" } as const;
const inboxRule = { permission: "admin.center_inbox" } as const;
const TEN_MINUTES = 10 * 60_000;

// ─────────────── /api/viewer/messages — the signed-in account's own threads ───────────────

export const myMessageRoutes = {
  /** GET → own threads; POST { subject, body } → new thread. */
  collection: {
    GET: handle(async (req: Request) => {
      const user = await requireAccess(req, viewerRule);
      return ok({ items: await myMessages(user.id) });
    }),
    POST: handle(async (req: Request) => {
      // An unlinked account may write too (e.g. to ask for its link); the thread then has no person.
      const user = await requireAccess(req, viewerRule);
      rateLimit(`center-message:${user.id}`, 5, TEN_MINUTES);
      const v = await parseBody(req, newMessageSchema);
      const id = await sendMessage(user, await ownPersonId(user.id), v);
      return created({ message: "پیام شما برای رئیس مرکز ثبت شد", item: { id } });
    }),
  },
  /** POST { body, close } → follow-up on an own open thread. */
  posts: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, viewerRule);
    const id = await idParam(ctx);
    rateLimit(`center-message-post:${user.id}`, 20, TEN_MINUTES);
    await addMyPost(user, id, await parseBody(req, postSchema));
    return created({ message: "توضیح شما ثبت شد", item: { id } });
  }),
  /** POST → close an own thread. */
  close: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, viewerRule);
    await closeMyMessage(user, await idParam(ctx));
    return ok({ message: "پیام بسته شد" });
  }),
};

// ─────────────── /api/admin/center-messages — the centre-head inbox ───────────────

const listQuery = z.object({ status: z.enum(MESSAGE_STATUS_VALUES).optional() });

export const inboxRoutes = {
  GET: handle(async (req: Request) => {
    await requireAccess(req, inboxRule);
    return ok({ items: await inboxMessages(parseQuery(req, listQuery).status) });
  }),
  /** PATCH { status } on one thread. */
  status: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, inboxRule);
    const { status } = await parseBody(req, statusSchema);
    await setMessageStatus(user, await idParam(ctx), status);
    return ok({ message: "وضعیت پیام به‌روز شد" });
  }),
  /** POST { body, close } → reply of the centre. */
  reply: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, inboxRule);
    const id = await idParam(ctx);
    await replyAsCentre(user, id, await parseBody(req, postSchema));
    return created({ message: "پاسخ ثبت شد", item: { id } });
  }),
};
