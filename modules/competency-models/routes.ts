import "server-only";
import { requireAccess } from "@/lib/access";
import { logAdminChange } from "@/lib/audit";
import { crudRoutes } from "@/lib/crud";
import { notFound } from "@/lib/errors";
import { handle, ok, parseBody } from "@/lib/http";
import { competencyModelSchema, modelStatusActionSchema } from "./schema";
import { competencyModelService, getModelDto } from "./service";
import { changeModelStatus, statusSummary } from "./workflow";

const RULE = { permission: "admin.competencies" } as const;

/** GET/POST /api/admin/competency-models and GET/PUT/DELETE …/<id> (PUT/DELETE: drafts only). */
export const competencyModelRoutes = crudRoutes({
  resource: "competency_models",
  label: "مدل شایستگی",
  read: RULE,
  createSchema: competencyModelSchema,
  updateSchema: competencyModelSchema,
  service: competencyModelService,
  summary: (r) => `${r.name} (نسخه‌ی ${r.version})`,
});

const MESSAGES = {
  approve: "مدل شایستگی تأیید شد",
  archive: "مدل شایستگی بایگانی شد",
  new_version: "پیش‌نویس نسخه‌ی جدید ساخته شد",
} as const;

/** POST /api/admin/competency-models/<id>/status — approve / archive / new_version. */
export const POST_STATUS = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireAccess(req, RULE);
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
  const action = await parseBody(req, modelStatusActionSchema);
  const targetId = await changeModelStatus(id, action);
  const item = (await getModelDto(targetId))!;
  await logAdminChange({
    actor: user,
    action: action.action === "new_version" ? "create" : "update",
    resource: "competency_models",
    resourceId: item.id,
    summary: statusSummary(item, action),
    metadata: { statusAction: action.action, sourceId: id },
  });
  return ok({ message: MESSAGES[action.action], item });
});
