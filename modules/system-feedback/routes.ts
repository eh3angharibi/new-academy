import "server-only";
import { logReportAccess } from "@/lib/audit";
import { requireAccess } from "@/lib/access";
import { handle, ok, parseBody } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { feedbackSchema } from "./schema";
import { feedbackReport, myFeedback, saveMyFeedback } from "./service";

/** GET / PUT { rating, comment } /api/viewer/feedback — the signed-in account's own opinion. */
export const myFeedbackRoutes = {
  GET: handle(async (req: Request) => {
    const user = await requireAccess(req, { permission: "viewer.feedback" });
    return ok({ item: await myFeedback(user.id) });
  }),
  PUT: handle(async (req: Request) => {
    const user = await requireAccess(req, { permission: "viewer.feedback" });
    rateLimit(`system-feedback:${user.id}`, 10, 10 * 60_000);
    await saveMyFeedback(user, await parseBody(req, feedbackSchema));
    return ok({ message: "از اینکه نظرتان را ثبت کردید سپاسگزاریم" });
  }),
};

/** GET /api/admin/system-feedback — the report; each read is recorded (report audit). */
export const feedbackReportRoute = handle(async (req: Request) => {
  const user = await requireAccess(req, { permission: "admin.system_feedback" });
  const report = await feedbackReport();
  await logReportAccess({
    actor: user,
    reportKey: "system_feedback",
    action: "view",
    route: "/api/admin/system-feedback",
  });
  return ok(report);
});
