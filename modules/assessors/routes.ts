import "server-only";
import { crudRoutes } from "@/lib/crud";
import { assessorSchema } from "./schema";
import { assessorService } from "./service";

/** GET/POST /api/admin/assessors and GET/PUT/DELETE …/<id>. */
export const assessorRoutes = crudRoutes({
  resource: "assessors",
  label: "ارزیاب",
  read: { permission: "admin.assessment_center" },
  createSchema: assessorSchema,
  updateSchema: assessorSchema,
  service: assessorService,
  summary: (r) => r.fullName,
});
