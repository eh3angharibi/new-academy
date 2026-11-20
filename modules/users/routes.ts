import "server-only";
import { crudRoutes } from "@/lib/crud";
import { userCreateSchema, userUpdateSchema } from "./schema";
import { userService } from "./service";

export const userRoutes = crudRoutes({
  resource: "users",
  label: "کاربر",
  read: { permission: "admin.users" },
  createSchema: userCreateSchema,
  updateSchema: userUpdateSchema,
  service: userService,
  summary: (u) => `${u.fullName} (${u.mobile})`,
});
