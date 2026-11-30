import "server-only";
import { requireAccess } from "@/lib/access";
import { logAdminChange } from "@/lib/audit";
import { crudRoutes } from "@/lib/crud";
import { badRequest, notFound } from "@/lib/errors";
import { created, handle, ok, parseBody } from "@/lib/http";
import { downloadName, saveUpload, uploadResponse } from "@/lib/uploads";
import { db } from "@/lib/db";
import { ownPersonId } from "@/modules/person-accounts/service";
import { idParam } from "@/modules/viewer/context";
import { CONTENT_ACTIONS, CONTENT_COVER_MIMES, CONTENT_FILE_MIMES } from "./kinds";
import { contentSchema, statusActionSchema } from "./schema";
import { changeStatus, contentFileIds, contentService } from "./service";
import { contentViewer, myContentFiles, recordAccess } from "./viewer";

const rule = { permission: "admin.content" } as const;
const DONE = {
  published: "محتوا منتشر شد",
  draft: "محتوا به پیش‌نویس برگشت",
  archived: "محتوا بایگانی شد",
} as const;
type Ctx = { params: Promise<{ id: string }> };

/** GET/POST /api/admin/shared-content and GET/PUT/DELETE …/<id> (audit diff includes the audience). */
export const contentRoutes = crudRoutes({
  resource: "shared_contents",
  label: "محتوا",
  read: rule,
  createSchema: contentSchema,
  updateSchema: contentSchema,
  service: contentService,
  summary: (c) => `${c.title} (${c.kindLabel}، ${c.statusLabel})`,
});

/** POST /api/admin/shared-content/<id>/status { action } — publish / unpublish / archive / restore. */
export const statusRoute = handle(async (req: Request, ctx: Ctx) => {
  const user = await requireAccess(req, rule);
  const id = await idParam(ctx);
  const { action } = await parseBody(req, statusActionSchema);
  const r = await changeStatus(id, action);
  await logAdminChange({
    actor: user,
    action: "update",
    resource: "shared_contents",
    resourceId: id,
    summary: `${CONTENT_ACTIONS[action].label}: ${r.title}`,
    metadata: { status: { from: r.from, to: r.to } },
  });
  return ok({ message: DONE[r.to] });
});

/** POST /api/admin/shared-content/uploads?slot=file|cover — a temporary upload, attached on save. */
export const uploadRoute = handle(async (req: Request) => {
  const user = await requireAccess(req, rule);
  const slot = new URL(req.url).searchParams.get("slot");
  if (slot !== "file" && slot !== "cover") throw badRequest("نوع فایل نامعتبر است");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw badRequest("بدنه‌ی درخواست معتبر نیست");
  }
  const file = await saveUpload(
    user,
    form.get("file"),
    slot === "file" ? CONTENT_FILE_MIMES : CONTENT_COVER_MIMES,
  );
  return created({ message: "فایل بارگذاری شد", file });
});

/** GET /api/admin/shared-content/<id>/(file|cover) — admin preview in any status. */
export const adminFileRoute = (slot: "file" | "cover") =>
  handle(async (req: Request, ctx: Ctx) => {
    await requireAccess(req, rule);
    const c = await contentFileIds(await idParam(ctx));
    const uploadId = slot === "file" ? c?.fileId : c?.coverId;
    const row = uploadId ? await db.uploadArtifact.findUnique({ where: { id: uploadId } }) : null;
    const res = row
      ? await uploadResponse(row.id, "inline", { fileName: downloadName(c!.title, row.originalName) })
      : null;
    if (!res) throw notFound("فایل یافت نشد");
    return res;
  });

/**
 * GET /api/viewer/content/<id>/(file|cover)[?download=1] — checked against status and audience on
 * every request, so unpublishing, archiving or an audience change closes old links at once.
 * A content the viewer may not see is «not found», never «forbidden» (nothing is revealed).
 */
export const viewerFileRoute = (slot: "file" | "cover") =>
  handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, { permission: "viewer.content" });
    const id = await idParam(ctx);
    // The account's own linked record (D-1701); unlinked accounts see only «همه» content (D-1903).
    const c = await myContentFiles(await contentViewer(await ownPersonId(user.id)), id);
    const uploadId = slot === "file" ? c?.fileId : c?.coverId;
    const row = uploadId ? await db.uploadArtifact.findUnique({ where: { id: uploadId } }) : null;
    if (!c || !row) throw notFound("محتوا یا فایل در دسترس نیست");
    const download = slot === "file" && new URL(req.url).searchParams.get("download") === "1";
    const res = await uploadResponse(row.id, download ? "attachment" : "inline", {
      fileName: downloadName(c.title, row.originalName),
    });
    if (!res) throw notFound("محتوا یا فایل در دسترس نیست");
    if (slot === "file") await recordAccess(id, user.id, download ? "download" : "view");
    return res;
  });
