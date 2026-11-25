import "server-only";
import { crudRoutes } from "@/lib/crud";
import { pathSchema } from "./schema";
import { pathService } from "./service";

/** GET/POST /api/admin/learning-paths and GET/PUT/DELETE …/<id>. */
export const pathRoutes = crudRoutes({
  resource: "learning_paths",
  label: "مسیر یادگیری",
  read: { permission: "admin.learning_development" },
  createSchema: pathSchema,
  updateSchema: pathSchema,
  service: pathService,
  summary: (p) => p.name,
});
