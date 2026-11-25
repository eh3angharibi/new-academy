import "server-only";
import { requireAccess } from "@/lib/access";
import { logAdminChange } from "@/lib/audit";
import { crudRoutes } from "@/lib/crud";
import { notFound } from "@/lib/errors";
import { handle, ok } from "@/lib/http";
import { toPersianDigits } from "@/lib/normalize";
import { planItemSchema, planSchema } from "./schema";
import { generateFromPaths, getPlanDto, planItemService, planService } from "./service";

const rule = { permission: "admin.learning_development" } as const;

/** GET/POST /api/admin/learning-plans and GET/PUT/DELETE …/<id>. */
export const planRoutes = crudRoutes({
  resource: "learning_plans",
  label: "برنامه‌ی سالانه‌ی آموزش",
  read: rule,
  createSchema: planSchema,
  updateSchema: planSchema,
  service: planService,
  summary: (p) => `${p.title} (${p.year})`,
});

/** GET (?planId=)/POST /api/admin/learning-plan-items and GET/PUT/DELETE …/<id>. */
export const planItemRoutes = crudRoutes({
  resource: "learning_plan_items",
  label: "ردیف برنامه‌ی آموزش",
  read: rule,
  createSchema: planItemSchema,
  updateSchema: planItemSchema,
  service: planItemService,
  summary: (i) => `${i.course.title} — ${i.quarterLabel}`,
});

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/learning-plans/<id>/generate — draft rows from learning-path demand. */
export const generateRoute = handle(async (req: Request, ctx: Ctx) => {
  const user = await requireAccess(req, rule);
  const plan = await getPlanDto((await ctx.params).id);
  if (!plan) throw notFound();
  const r = await generateFromPaths(plan.id);
  await logAdminChange({
    actor: user,
    action: "update",
    resource: "learning_plans",
    resourceId: plan.id,
    summary: `افزودن ${r.added} ردیف از تقاضای مسیرهای یادگیری به ${plan.title}`,
  });
  const skipped = r.skipped ? `؛ ${toPersianDigits(r.skipped)} دوره از قبل در برنامه بود` : "";
  return ok({
    message: r.added
      ? `${toPersianDigits(r.added)} ردیف از تقاضای مسیرهای یادگیری اضافه شد${skipped}`
      : `ردیف تازه‌ای لازم نبود${skipped}`,
  });
});
