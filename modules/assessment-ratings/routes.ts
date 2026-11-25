import "server-only";
import { requireAccess } from "@/lib/access";
import { logAdminChange } from "@/lib/audit";
import { badRequest, notFound } from "@/lib/errors";
import { handle, ok, parseBody } from "@/lib/http";
import { getIntegration, reopenIntegration, saveIntegration } from "./integration";
import { integrationSchema, ratingSheetSchema } from "./schema";
import { assessorOfUser, getSheet, saveSheet } from "./service";

type Ctx = { params: Promise<{ id: string }> };
const ADMIN = { permission: "admin.assessment_center" } as const;
const PANEL = { permission: "assessor.panel" } as const;

async function idOf(ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
  return id;
}

/** GET/PUT /api/assessor/candidates/<id>/ratings — the signed-in assessor’s own sheet (D-810). */
export const assessorSheet = {
  GET: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, PANEL);
    return ok({ sheet: await getSheet(await idOf(ctx), await assessorOfUser(user.id)) });
  }),
  PUT: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, PANEL);
    const id = await idOf(ctx);
    const assessorId = await assessorOfUser(user.id);
    const sheet = await saveSheet(id, assessorId, await parseBody(req, ratingSheetSchema));
    return ok({ message: "نمره‌ها ذخیره شد", sheet });
  }),
};

/** GET/PUT /api/admin/assessment-candidates/<id>/ratings?assessorId= — entry on behalf of an assessor. */
export const adminSheet = {
  GET: handle(async (req: Request, ctx: Ctx) => {
    await requireAccess(req, ADMIN);
    const assessorId = new URL(req.url).searchParams.get("assessorId");
    if (!assessorId) throw badRequest("ارزیاب را مشخص کنید");
    return ok({ sheet: await getSheet(await idOf(ctx), assessorId) });
  }),
  PUT: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, ADMIN);
    const id = await idOf(ctx);
    const body = await parseBody(req, ratingSheetSchema);
    if (!body.assessorId) throw badRequest("ارزیاب را مشخص کنید");
    const sheet = await saveSheet(id, body.assessorId, body);
    await logAdminChange({
      actor: user,
      action: "update",
      resource: "assessment_ratings",
      resourceId: id,
      summary: `ثبت نمره‌ی ${sheet.assessor.fullName} برای ${sheet.candidate.fullName}`,
    });
    return ok({ message: "نمره‌ها ذخیره شد", sheet });
  }),
};

/** GET/PUT /api/admin/assessment-candidates/<id>/integration; DELETE = reopen a finalized result. */
export const integrationRoutes = {
  GET: handle(async (req: Request, ctx: Ctx) => {
    await requireAccess(req, ADMIN);
    return ok({ item: await getIntegration(await idOf(ctx)) });
  }),
  PUT: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, ADMIN);
    const id = await idOf(ctx);
    const body = await parseBody(req, integrationSchema);
    const item = await saveIntegration(id, body, user);
    await logAdminChange({
      actor: user,
      action: "update",
      resource: "assessment_candidates",
      resourceId: id,
      summary: `${body.finalize ? "نهایی‌سازی" : "ذخیره‌ی"} نتیجه‌ی ${item.candidate.fullName}`,
    });
    return ok({ message: body.finalize ? "نتیجه نهایی شد" : "نیم‌رخ ذخیره شد", item: { ...item, id } });
  }),
  DELETE: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, ADMIN);
    const id = await idOf(ctx);
    const item = await reopenIntegration(id, user);
    await logAdminChange({
      actor: user,
      action: "update",
      resource: "assessment_candidates",
      resourceId: id,
      summary: `بازگشایی نتیجه‌ی ${item.candidate.fullName}`,
    });
    return ok({ message: "نتیجه بازگشایی شد" });
  }),
};
