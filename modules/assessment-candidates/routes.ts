import "server-only";
import { crudRoutes } from "@/lib/crud";
import { candidateSchema } from "./schema";
import { candidateService } from "./service";

/** GET/POST /api/admin/assessment-candidates and GET/PUT/DELETE …/<id>. */
export const candidateRoutes = crudRoutes({
  resource: "assessment_candidates",
  label: "شرکت‌کننده",
  read: { permission: "admin.assessment_center" },
  createSchema: candidateSchema,
  updateSchema: candidateSchema,
  service: candidateService,
  summary: (r) => `${r.person.fullName} — ${r.center.code}`,
});
