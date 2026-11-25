import "server-only";
import { crudRoutes } from "@/lib/crud";
import { entryPathSchema } from "./schema";
import { entryPathService } from "./service";

/** GET/POST /api/admin/hr/entry-paths and GET/PUT/DELETE …/<id>. */
export const entryPathRoutes = crudRoutes({
  resource: "entry_paths",
  label: "نحوه‌ی ورود",
  read: { permission: "admin.hr_core" },
  createSchema: entryPathSchema,
  updateSchema: entryPathSchema,
  service: entryPathService,
  summary: (r) => r.name,
});
