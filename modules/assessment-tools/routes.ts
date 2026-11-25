import "server-only";
import { crudRoutes } from "@/lib/crud";
import { assessmentToolSchema } from "./schema";
import { assessmentToolService } from "./service";

/** GET/POST /api/admin/assessment-tools and GET/PUT/DELETE …/<id>. */
export const assessmentToolRoutes = crudRoutes({
  resource: "assessment_tools",
  label: "ابزار ارزیابی",
  read: { permission: "admin.assessment_center" },
  createSchema: assessmentToolSchema,
  updateSchema: assessmentToolSchema,
  service: assessmentToolService,
  summary: (r) => r.name,
});
