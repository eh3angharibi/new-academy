import "server-only";
import { requireAccess } from "@/lib/access";
import { logAdminChange } from "@/lib/audit";
import { crudRoutes } from "@/lib/crud";
import { notFound } from "@/lib/errors";
import { created, handle, ok, parseBody } from "@/lib/http";
import { candidateStatusOf } from "./kinds";
import { addCandidateSchema, candidateSchema, needSchema } from "./schema";
import { addCandidate, getCandidate, needService, updateCandidate } from "./service";
import { db } from "@/lib/db";

const rule = { permission: "admin.organizing" } as const;
type Ctx = { params: Promise<{ id: string }> };

/** GET/POST /api/admin/succession-needs and GET/PUT/DELETE …/<id>. */
export const needRoutes = crudRoutes({
  resource: "succession_needs",
  label: "نیاز مدیریتی",
  read: rule,
  createSchema: needSchema,
  updateSchema: needSchema,
  service: needService,
  summary: (n) => `${n.post.title} — ${n.post.unit} (${n.reasonLabel})`,
});

/** POST /api/admin/succession-needs/<id>/candidates — shortlist a person. */
export const addCandidateRoute = handle(async (req: Request, ctx: Ctx) => {
  const user = await requireAccess(req, rule);
  const need = await needService.get(user, (await ctx.params).id);
  if (!need) throw notFound();
  const { personId } = await parseBody(req, addCandidateSchema);
  const id = await addCandidate(need.id, personId);
  const c = (await getCandidate(id))!;
  await logAdminChange({
    actor: user,
    action: "create",
    resource: "succession_candidates",
    resourceId: id,
    summary: `${c.person.fullName} برای ${need.post.title} — ${need.post.unit}`,
  });
  return created({ message: `${c.person.fullName} به فهرست بررسی اضافه شد`, item: { id } });
});

/** PUT/DELETE /api/admin/succession-candidates/<id>. */
export const candidateRoutes = {
  PUT: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, rule);
    const before = await getCandidate((await ctx.params).id);
    if (!before) throw notFound();
    const values = await parseBody(req, candidateSchema);
    await updateCandidate(before.id, values);
    await logAdminChange({
      actor: user,
      action: "update",
      resource: "succession_candidates",
      resourceId: before.id,
      summary: `${before.person.fullName}: ${candidateStatusOf(values.status).label}`,
    });
    return ok({ message: "وضعیت نامزد ذخیره شد", item: { id: before.needId } });
  }),
  DELETE: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, rule);
    const before = await getCandidate((await ctx.params).id);
    if (!before) throw notFound();
    await db.successionCandidate.delete({ where: { id: before.id } });
    await logAdminChange({
      actor: user,
      action: "delete",
      resource: "succession_candidates",
      resourceId: before.id,
      summary: `${before.person.fullName} از فهرست بررسی حذف شد`,
    });
    return ok({ message: "از فهرست بررسی حذف شد" });
  }),
};
