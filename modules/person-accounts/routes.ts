import "server-only";
import { requireAccess } from "@/lib/access";
import { notFound } from "@/lib/errors";
import { handle, ok, parseBody } from "@/lib/http";
import { linkAccountSchema } from "./schema";
import { linkAccount, personAccount, unlinkAccount } from "./service";

// Linking decides whose report card an account can open, so it needs account management (D-1704).
const rule = { permission: "admin.users" } as const;
type Ctx = { params: Promise<{ id: string }> };

async function idOf(ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
  return id;
}

/** GET / PUT { mobile } / DELETE /api/admin/hr/people/<id>/account. */
export const personAccountRoutes = {
  GET: handle(async (req: Request, ctx: Ctx) => {
    await requireAccess(req, rule);
    return ok({ account: await personAccount(await idOf(ctx)) });
  }),
  PUT: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, rule);
    const id = await idOf(ctx);
    const { mobile } = await parseBody(req, linkAccountSchema);
    return ok({ message: "حساب کاربری به پرونده متصل شد", account: await linkAccount(id, mobile, user) });
  }),
  DELETE: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, rule);
    await unlinkAccount(await idOf(ctx), user);
    return ok({ message: "اتصال حساب کاربری قطع شد", account: null });
  }),
};
