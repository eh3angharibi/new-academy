import "server-only";
import { requireAccess } from "@/lib/access";
import { crudRoutes } from "@/lib/crud";
import { db } from "@/lib/db";
import { forbidden, notFound } from "@/lib/errors";
import { handle, ok, parseBody } from "@/lib/http";
import { zId } from "@/lib/zod";
import { personService } from "@/modules/people/service";
import { TAG_ACCESS, TAG_MANAGEMENT } from "./access";
import { behaviorTagSchema, recordTagsSchema } from "./schema";
import { allowedTagSources, behaviorTagService, recordTags, removeRecordedTag } from "./service";

export const behaviorTagRoutes = crudRoutes({
  resource: "behavior_tag",
  label: "برچسب رفتاری",
  read: TAG_MANAGEMENT,
  createSchema: behaviorTagSchema,
  updateSchema: behaviorTagSchema,
  service: behaviorTagService,
  summary: (row) => row.name,
});

export const recordPersonTags = handle(
  async (request: Request, ctx: { params: Promise<{ personId: string }> }) => {
    const actor = await requireAccess(request, TAG_ACCESS);
    const personId = zId().safeParse((await ctx.params).personId);
    if (!personId.success) throw notFound();
    const { source, tagIds } = await parseBody(request, recordTagsSchema);
    if (!allowedTagSources(actor).includes(source)) throw forbidden();
    if (!(await personService.get(actor, personId.data))) throw notFound("فرد یافت نشد");
    const count = await recordTags(personId.data, source, tagIds, actor);
    return ok({
      message: count ? "برچسب‌های رفتاری ثبت شدند" : "این برچسب‌ها قبلاً برای این واحد ثبت شده‌اند",
    });
  },
);

export const deletePersonTag = handle(
  async (request: Request, ctx: { params: Promise<{ personId: string; id: string }> }) => {
    const actor = await requireAccess(request, TAG_ACCESS);
    const { personId, id } = await ctx.params;
    if (!zId().safeParse(personId).success || !zId().safeParse(id).success) throw notFound();
    if (!(await personService.get(actor, personId))) throw notFound("فرد یافت نشد");
    const assignment = await db.personBehaviorTag.findUnique({
      where: { id, personId },
      select: { id: true, personId: true, tagId: true, source: true },
    });
    if (!assignment) throw notFound("برچسب ثبت‌شده یافت نشد");
    if (!allowedTagSources(actor).includes(assignment.source)) throw forbidden();
    await removeRecordedTag(assignment, actor);
    return ok({ message: "ثبت برچسب برای این واحد حذف شد" });
  },
);
