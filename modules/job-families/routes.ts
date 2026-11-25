import "server-only";
import { crudRoutes } from "@/lib/crud";
import { POSITIONS_RULE } from "@/modules/positions/paths";
import { jobFamilySchema } from "./schema";
import { jobFamilyService } from "./service";

export const jobFamilyRoutes = crudRoutes({
  resource: "job_families",
  label: "گروه شغلی",
  read: POSITIONS_RULE,
  createSchema: jobFamilySchema,
  updateSchema: jobFamilySchema,
  service: jobFamilyService,
  summary: (f) => f.name,
});
