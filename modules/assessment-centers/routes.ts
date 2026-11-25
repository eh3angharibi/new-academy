import "server-only";
import type { ZodType } from "zod";
import { requireAccess } from "@/lib/access";
import { logAdminChange } from "@/lib/audit";
import { crudRoutes } from "@/lib/crud";
import { notFound } from "@/lib/errors";
import { handle, ok, parseBody } from "@/lib/http";
import type { CenterDto } from "./schema";
import { centerSchema, exercisesSchema, teamSchema } from "./schema";
import { centerService, saveExercises, saveTeam } from "./service";

const RULE = { permission: "admin.assessment_center" } as const;

/** GET/POST /api/admin/assessment-centers and GET/PUT/DELETE …/<id>. */
export const centerRoutes = crudRoutes({
  resource: "assessment_centers",
  label: "کانون ارزیابی",
  read: RULE,
  createSchema: centerSchema,
  updateSchema: centerSchema,
  service: centerService,
  summary: (r) => `${r.code} — ${r.title}`,
});

type Ctx = { params: Promise<{ id: string }> };

/** PUT handler for a sub-resource of a centre (team, exercises) with an audit entry. */
function centerPart<T>(schema: ZodType<T>, save: (id: string, v: T) => Promise<CenterDto>, what: string) {
  return handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, RULE);
    const { id } = await ctx.params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
    const item = await save(id, await parseBody(req, schema));
    await logAdminChange({
      actor: user,
      action: "update",
      resource: "assessment_centers",
      resourceId: id,
      summary: `${what} کانون ${item.code}`,
    });
    return ok({ message: `${what} ذخیره شد`, item });
  });
}

/** PUT /api/admin/assessment-centers/<id>/team */
export const PUT_TEAM = centerPart(teamSchema, saveTeam, "تیم ارزیابان");
/** PUT /api/admin/assessment-centers/<id>/exercises */
export const PUT_EXERCISES = centerPart(exercisesSchema, saveExercises, "تمرین‌ها");
