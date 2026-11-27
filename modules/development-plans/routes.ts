import "server-only";
import { requireAccess } from "@/lib/access";
import { logAdminChange } from "@/lib/audit";
import { notFound } from "@/lib/errors";
import { created, handle, ok, parseBody } from "@/lib/http";
import { toPersianDigits } from "@/lib/normalize";
import { planStatusOf } from "./kinds";
import { createPlanItemSchema, planEnrollSchema, planStatusSchema } from "./schema";
import { changePlanStatus, createPlanItem, enrollFromPlan, planItemSummary } from "./service";

/** Making and deciding IDP items is learning work (D-916); gap numbers need assessment access. */
const rule = { permission: "admin.learning_development" } as const;
const resource = "development_plan_items";
type Ctx = { params: Promise<{ id: string }> };

async function idOf(ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
  return id;
}

/** POST /api/admin/development-plan-items — recommendation → IDP item («پیشنهادی»). */
export const planItemsRoute = {
  POST: handle(async (req: Request) => {
    const user = await requireAccess(req, rule);
    const item = await createPlanItem(await parseBody(req, createPlanItemSchema), user);
    await logAdminChange({
      actor: user,
      action: "create",
      resource,
      resourceId: item.id,
      summary: `ثبت پیشنهاد ${planItemSummary(item)} در برنامه‌ی توسعه`,
    });
    return created({ message: "پیشنهاد در برنامه‌ی توسعه‌ی فردی ثبت شد", item: { id: item.id } });
  }),
};

/** POST …/<id>/status */
export const planStatusRoute = {
  POST: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, rule);
    const id = await idOf(ctx);
    const v = await parseBody(req, planStatusSchema);
    const item = await changePlanStatus(id, v, user);
    await logAdminChange({
      actor: user,
      action: "update",
      resource,
      resourceId: id,
      summary: `${planItemSummary(item)}: ${planStatusOf(item.status).label}`,
    });
    return ok({ message: "وضعیت آیتم برنامه‌ی توسعه ذخیره شد", item: { id } });
  }),
};

/** POST …/<id>/enroll */
export const planEnrollRoute = {
  POST: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, rule);
    const id = await idOf(ctx);
    const r = await enrollFromPlan(id, await parseBody(req, planEnrollSchema), user);
    await logAdminChange({
      actor: user,
      action: "update",
      resource,
      resourceId: id,
      summary: "ثبت‌نام در اجرای دوره از برنامه‌ی توسعه",
    });
    const pre = r.prerequisites.length
      ? `. توجه: پیش‌نیاز مسیر یادگیری گذرانده نشده — ${r.prerequisites.join("؛ ")}`
      : "";
    return ok({
      message: `${r.added ? "ثبت‌نام انجام شد" : `فرد از قبل در این اجرا بود (${toPersianDigits(r.skipped)})؛ به آیتم وصل شد`}${pre}`,
      item: { id },
    });
  }),
};
