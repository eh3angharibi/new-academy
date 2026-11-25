import "server-only";
import { requireAccess } from "@/lib/access";
import { crudRoutes } from "@/lib/crud";
import { badRequest, notFound } from "@/lib/errors";
import { created, handle } from "@/lib/http";
import { saveUpload, uploadResponse } from "@/lib/uploads";
import { SYLLABUS_MIMES } from "./kinds";
import { learningCourseSchema } from "./schema";
import { courseSyllabusId, learningCourseService } from "./service";

const rule = { permission: "admin.learning_development" } as const;

/** GET/POST /api/admin/learning-courses and GET/PUT/DELETE …/<id>. */
export const learningCourseRoutes = crudRoutes({
  resource: "learning_courses",
  label: "دوره‌ی آموزشی",
  read: rule,
  createSchema: learningCourseSchema,
  updateSchema: learningCourseSchema,
  service: learningCourseService,
  summary: (c) => (c.code ? `${c.title} (${c.code})` : c.title),
});

/** POST multipart `{ file }` → stores a syllabus document; the form then sends `syllabusFileId`. */
export const courseUploadRoute = handle(async (req: Request) => {
  const user = await requireAccess(req, rule);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw badRequest("بدنه‌ی درخواست معتبر نیست");
  }
  const file = await saveUpload(user, form.get("file"), SYLLABUS_MIMES);
  return created({ message: "فایل بارگذاری شد", file });
});

type Ctx = { params: Promise<{ id: string }> };

/** GET a course's syllabus file (download). */
export const courseSyllabusRoute = handle(async (req: Request, ctx: Ctx) => {
  await requireAccess(req, rule);
  const fileId = await courseSyllabusId((await ctx.params).id);
  const res = fileId ? await uploadResponse(fileId, "attachment") : null;
  if (!res) throw notFound("فایل یافت نشد");
  return res;
});
