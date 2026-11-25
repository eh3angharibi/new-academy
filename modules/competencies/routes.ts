import "server-only";
import { crudRoutes } from "@/lib/crud";
import { competencySchema } from "./schema";
import { competencyService } from "./service";

/** GET/POST /api/admin/competencies and GET/PUT/DELETE …/<id>. */
export const competencyRoutes = crudRoutes({
  resource: "competencies",
  label: "شایستگی",
  read: { permission: "admin.competencies" },
  createSchema: competencySchema,
  updateSchema: competencySchema,
  service: competencyService,
  summary: (r) => r.name,
});
