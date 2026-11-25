import "server-only";
import { requireAccess } from "@/lib/access";
import { logAdminChange, logReportAccess } from "@/lib/audit";
import { badRequest, notFound } from "@/lib/errors";
import { created, handle, ok, parseBody } from "@/lib/http";
import { saveUpload, uploadResponse } from "@/lib/uploads";
import { DETAILED_REPORT_MIMES, detailedReportFileId, saveDetailedReport } from "./detailed-report";
import { detailedReportSchema } from "./schema";

const ADMIN = { permission: "admin.assessment_center" } as const;
type Ctx = { params: Promise<{ id: string }> };

async function idOf(ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
  return id;
}

/** POST /api/admin/assessment-candidates/uploads — multipart `{ file }`; the form then sends `fileId`. */
export const POST_DETAILED_UPLOAD = handle(async (req: Request) => {
  const user = await requireAccess(req, ADMIN);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw badRequest("بدنه‌ی درخواست معتبر نیست");
  }
  const file = await saveUpload(user, form.get("file"), DETAILED_REPORT_MIMES);
  return created({ message: "فایل بارگذاری شد", file });
});

/** GET (download, audited) and PUT `{ fileId }` …/assessment-candidates/<id>/detailed-report (D-818). */
export const detailedReportRoutes = {
  GET: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, ADMIN);
    const id = await idOf(ctx);
    const fileId = await detailedReportFileId(id);
    const res = fileId ? await uploadResponse(fileId, "attachment") : null;
    if (!res) throw notFound("کارنامه‌ی تفصیلی بارگذاری نشده است");
    await logReportAccess({
      actor: user,
      reportKey: "detailed_report",
      action: "export",
      route: new URL(req.url).pathname,
      metadata: { candidateId: id },
    });
    return res;
  }),
  PUT: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, ADMIN);
    const id = await idOf(ctx);
    const item = await saveDetailedReport(id, await parseBody(req, detailedReportSchema), user);
    await logAdminChange({
      actor: user,
      action: "update",
      resource: "assessment_candidates",
      resourceId: id,
      summary: item.file ? `بارگذاری کارنامه‌ی تفصیلی «${item.file.name}»` : "حذف کارنامه‌ی تفصیلی",
    });
    return ok({
      message: item.file ? "کارنامه‌ی تفصیلی ذخیره شد" : "کارنامه‌ی تفصیلی حذف شد",
      item: { id, ...item },
    });
  }),
};
