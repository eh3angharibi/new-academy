import "server-only";
import { crudRoutes } from "@/lib/crud";
import { POSITIONS_RULE } from "@/modules/positions/paths";
import { workPostSchema } from "./schema";
import { workPostService } from "./service";

export const workPostRoutes = crudRoutes({
  resource: "work_posts",
  label: "پست سازمانی",
  read: POSITIONS_RULE,
  createSchema: workPostSchema,
  updateSchema: workPostSchema,
  service: workPostService,
  summary: (p) => p.displayLabel,
});
