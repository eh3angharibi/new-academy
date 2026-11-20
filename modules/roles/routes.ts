import "server-only";
import { crudRoutes } from "@/lib/crud";
import { roleSchema } from "./schema";
import { roleService } from "./service";

export const roleRoutes = crudRoutes({
  resource: "roles",
  label: "نقش",
  read: { permission: "admin.roles" },
  createSchema: roleSchema,
  updateSchema: roleSchema,
  service: roleService,
  summary: (r) => `${r.name} (${r.slug})`,
});
