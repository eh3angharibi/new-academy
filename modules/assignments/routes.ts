import "server-only";
import { requireAccess } from "@/lib/access";
import { crudRoutes } from "@/lib/crud";
import { badRequest } from "@/lib/errors";
import { handle, ok } from "@/lib/http";
import { assignmentSchema } from "./schema";
import { assignablePosts, assignmentService } from "./service";

const rule = { permission: "admin.hr_core" } as const;

export const assignmentRoutes = crudRoutes({
  resource: "assignments",
  label: "انتصاب",
  read: rule,
  createSchema: assignmentSchema,
  updateSchema: assignmentSchema,
  service: assignmentService,
  summary: (a) => `${a.personName} ← ${a.postLabel} (از ${a.effectiveFrom})`,
});

/** GET `?orgUnitId=` → posts of that unit with requirements and occupancy (for the form). */
export const assignablePostsRoute = handle(async (req: Request) => {
  await requireAccess(req, rule);
  const orgUnitId = new URL(req.url).searchParams.get("orgUnitId") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(orgUnitId)) throw badRequest("واحد سازمانی معتبر نیست");
  return ok({ items: await assignablePosts(orgUnitId) });
});
