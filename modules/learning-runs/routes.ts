import "server-only";
import { requireAccess } from "@/lib/access";
import { logAdminChange } from "@/lib/audit";
import { crudRoutes } from "@/lib/crud";
import { notFound } from "@/lib/errors";
import { handle, ok, parseBody } from "@/lib/http";
import { toPersianDigits } from "@/lib/normalize";
import {
  enrollPeople,
  finishRun,
  getEnrollment,
  importLicenses,
  listEnrollments,
  removeEnrollment,
  reopenRun,
  saveAttendance,
  saveScores,
  updateEnrollment,
} from "./enrollments";
import {
  attendanceSchema,
  enrollmentSchema,
  enrollSchema,
  licensesSchema,
  runSchema,
  scoresSchema,
  sessionsSchema,
} from "./schema";
import { getRunDto, runService, saveSessions } from "./service";

const rule = { permission: "admin.learning_development" } as const;
type Ctx = { params: Promise<{ id: string }> };

async function idOf(ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
  return id;
}

/** GET/POST /api/admin/learning-runs and GET/PUT/DELETE …/<id>. */
export const runRoutes = crudRoutes({
  resource: "learning_runs",
  label: "اجرای دوره",
  read: rule,
  createSchema: runSchema,
  updateSchema: runSchema,
  service: runService,
  summary: (r) => `${r.course.title} — ${r.title}`,
});

/** One audited write on a run: checks access, runs `fn`, logs `summary`. */
const runAction = <T>(
  parse: (req: Request) => Promise<T>,
  fn: (
    runId: string,
    body: T,
    user: Awaited<ReturnType<typeof requireAccess>>,
  ) => Promise<{ message: string; summary: string; data?: object }>,
) =>
  handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, rule);
    const id = await idOf(ctx);
    const body = await parse(req);
    const run = await getRunDto(id);
    if (!run) throw notFound();
    const res = await fn(id, body, user);
    await logAdminChange({
      actor: user,
      action: "update",
      resource: "learning_runs",
      resourceId: id,
      summary: `${res.summary} — ${run.course.title} (${run.title})`,
    });
    return ok({ message: res.message, item: { id }, ...res.data });
  });

const none = async () => null;

/** PUT …/<id>/sessions */
export const sessionsRoute = runAction(
  (req) => parseBody(req, sessionsSchema),
  async (id, body) => {
    await saveSessions(id, body);
    return { message: "جلسات ذخیره شد", summary: `ثبت ${toPersianDigits(body.sessions.length)} جلسه` };
  },
);

/** GET (list) / POST (bulk add) …/<id>/enrollments */
export const enrollmentsRoute = {
  GET: handle(async (req: Request, ctx: Ctx) => {
    await requireAccess(req, rule);
    return ok({ items: await listEnrollments(await idOf(ctx)) });
  }),
  POST: runAction(
    (req) => parseBody(req, enrollSchema),
    async (id, body, user) => {
      const r = await enrollPeople(id, body, user);
      const skipped = r.skipped ? `؛ ${toPersianDigits(r.skipped)} نفر از قبل ثبت‌نام داشتند` : "";
      const pre = r.prerequisites.length
        ? `. توجه: ${toPersianDigits(r.prerequisites.length)} نفر پیش‌نیاز مسیر یادگیری را نگذرانده‌اند — ${r.prerequisites.slice(0, 5).join("؛ ")}${r.prerequisites.length > 5 ? " و …" : ""}`
        : "";
      return {
        message: `${toPersianDigits(r.added)} نفر ثبت‌نام شدند${skipped}${pre}`,
        summary: `ثبت‌نام ${toPersianDigits(r.added)} نفر`,
      };
    },
  ),
};

/** PUT …/<id>/attendance */
export const attendanceRoute = runAction(
  (req) => parseBody(req, attendanceSchema),
  async (id, body) => {
    await saveAttendance(id, body);
    return { message: "حضور و غیاب ذخیره شد", summary: "ثبت حضور و غیاب" };
  },
);

/** PUT …/<id>/scores */
export const scoresRoute = runAction(
  (req) => parseBody(req, scoresSchema),
  async (id, body) => {
    await saveScores(id, body);
    return { message: "نمره‌ها ذخیره شد", summary: "ثبت نمره‌های ارزشیابی" };
  },
);

/** POST …/<id>/licenses — pasted SpotPlayer licences. */
export const licensesRoute = runAction(
  (req) => parseBody(req, licensesSchema),
  async (id, body) => {
    const r = await importLicenses(id, body.text);
    const miss = r.unmatched.length
      ? `؛ ${toPersianDigits(r.unmatched.length)} کد ملی در شرکت‌کنندگان این اجرا نبود: ${r.unmatched.slice(0, 10).map(toPersianDigits).join("، ")}`
      : "";
    return {
      message: `لایسنس ${toPersianDigits(r.updated)} نفر ثبت شد${miss}`,
      summary: `ورود لایسنس اسپات‌پلیر برای ${toPersianDigits(r.updated)} نفر`,
      data: { result: r },
    };
  },
);

/** POST = «ثبت نتایج» (finish), DELETE = reopen …/<id>/results */
export const resultsRoute = {
  POST: runAction(none, async (id, _b, user) => {
    const r = await finishRun(id, user);
    return {
      message: `نتایج ثبت شد: ${toPersianDigits(r.passed)} قبول از ${toPersianDigits(r.total)} نفر`,
      summary: "ثبت نتایج دوره",
    };
  }),
  DELETE: runAction(none, async (id, _b, user) => {
    await reopenRun(id, user.id);
    return { message: "نتایج بازگشایی شد", summary: "بازگشایی نتایج دوره" };
  }),
};

/** GET/PUT/DELETE /api/admin/learning-enrollments/<id> */
export const enrollmentRoute = {
  GET: handle(async (req: Request, ctx: Ctx) => {
    await requireAccess(req, rule);
    const item = await getEnrollment(await idOf(ctx));
    if (!item) throw notFound();
    return ok({ item });
  }),
  PUT: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, rule);
    const id = await idOf(ctx);
    const item = await updateEnrollment(id, await parseBody(req, enrollmentSchema), user.id);
    await logAdminChange({
      actor: user,
      action: "update",
      resource: "learning_enrollments",
      resourceId: id,
      summary: `ویرایش ثبت‌نام ${item.person.fullName}`,
    });
    return ok({ message: "ذخیره شد", item });
  }),
  DELETE: handle(async (req: Request, ctx: Ctx) => {
    const user = await requireAccess(req, rule);
    const id = await idOf(ctx);
    const item = await getEnrollment(id);
    if (!item) throw notFound();
    await removeEnrollment(id, user.id);
    await logAdminChange({
      actor: user,
      action: "delete",
      resource: "learning_enrollments",
      resourceId: id,
      summary: `حذف ${item.person.fullName} از دوره`,
    });
    return ok({ message: "حذف شد" });
  }),
};
