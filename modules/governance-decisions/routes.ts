import "server-only";
import { crudRoutes } from "@/lib/crud";
import { decisionSchema } from "./schema";
import { decisionService } from "./service";

/** GET/POST /api/admin/governance-decisions and GET/PUT/DELETE …/<id>. */
export const decisionRoutes = crudRoutes({
  resource: "governance_decisions",
  label: "مصوبه",
  read: { permission: "admin.organizing" },
  createSchema: decisionSchema,
  updateSchema: decisionSchema,
  service: decisionService,
  summary: (d) => `${d.number} — ${d.subject}`,
});
