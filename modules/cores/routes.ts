import "server-only";
import { requireAccess } from "@/lib/access";
import { logAdminChange } from "@/lib/audit";
import { crudRoutes } from "@/lib/crud";
import { notFound } from "@/lib/errors";
import { handle, ok, parseBody } from "@/lib/http";
import { toPersianDigits } from "@/lib/normalize";
import { syncCoreFamily, updateMembership } from "./membership";
import { programService, saveAttendance } from "./programs";
import { proposalService } from "./proposals";
import { attendanceSchema, coreSchema, membershipSchema, programSchema, proposalSchema } from "./schema";
import { coreService } from "./service";

const rule = { permission: "admin.organizing" } as const;
type Ctx = { params: Promise<{ id: string }> };

/** GET/POST /api/admin/cores and GET/PUT/DELETE …/<id>. */
export const coreRoutes = crudRoutes({
  resource: "expert_cores",
  label: "هسته",
  read: rule,
  createSchema: coreSchema,
  updateSchema: coreSchema,
  service: coreService,
  summary: (c) => c.title,
});

/** GET/POST /api/admin/core-programs and GET/PUT/DELETE …/<id>. */
export const programRoutes = crudRoutes({
  resource: "core_programs",
  label: "برنامه‌ی هسته",
  read: rule,
  createSchema: programSchema,
  updateSchema: programSchema,
  service: programService,
  summary: (p) => `${p.coreTitle} — ${p.title}`,
});

/** GET/POST /api/admin/core-proposals and GET/PUT/DELETE …/<id>. */
export const proposalRoutes = crudRoutes({
  resource: "core_proposals",
  label: "پیشنهاد هسته",
  read: rule,
  createSchema: proposalSchema,
  updateSchema: proposalSchema,
  service: proposalService,
  summary: (p) => `${p.coreTitle} — ${p.title} (${p.statusLabel})`,
});

/** POST /api/admin/cores/<id>/sync — re-sync memberships with the family's certificates. */
export const syncRoute = handle(async (req: Request, ctx: Ctx) => {
  const user = await requireAccess(req, rule);
  const core = await coreService.get(user, (await ctx.params).id);
  if (!core) throw notFound();
  const people = await syncCoreFamily(core.id);
  await logAdminChange({
    actor: user,
    action: "update",
    resource: "expert_cores",
    resourceId: core.id,
    summary: `همگام‌سازی اعضای ${core.title} با گواهینامه‌ها`,
  });
  return ok({ message: `عضویت ${toPersianDigits(people)} دارنده‌ی گواهینامه بررسی و همگام شد` });
});

/** PUT /api/admin/core-memberships/<id> — suspend or re-activate. */
export const membershipRoute = handle(async (req: Request, ctx: Ctx) => {
  const user = await requireAccess(req, rule);
  const id = (await ctx.params).id;
  const values = await parseBody(req, membershipSchema);
  const coreId = await updateMembership(id, values);
  await logAdminChange({
    actor: user,
    action: "update",
    resource: "core_memberships",
    resourceId: id,
    summary: `وضعیت عضویت: ${values.status === "active" ? "فعال" : "معلق"}`,
  });
  return ok({ message: "عضویت به‌روز شد", item: { id: coreId } });
});

/** PUT /api/admin/core-programs/<id>/attendance. */
export const attendanceRoute = handle(async (req: Request, ctx: Ctx) => {
  const user = await requireAccess(req, rule);
  const program = await programService.get(user, (await ctx.params).id);
  if (!program) throw notFound();
  await saveAttendance(program.id, await parseBody(req, attendanceSchema));
  await logAdminChange({
    actor: user,
    action: "update",
    resource: "core_programs",
    resourceId: program.id,
    summary: `دعوت و حضور «${program.title}»`,
  });
  return ok({ message: "دعوت و حضور ذخیره شد", item: { id: program.id } });
});
