import "server-only";
import { crudRoutes } from "@/lib/crud";
import { POSITIONS_RULE } from "@/modules/positions/paths";
import { jobTitleSchema } from "./schema";
import { jobTitleService } from "./service";

export const jobTitleRoutes = crudRoutes({
  resource: "job_titles",
  label: "عنوان شغلی",
  read: POSITIONS_RULE,
  createSchema: jobTitleSchema,
  updateSchema: jobTitleSchema,
  service: jobTitleService,
  summary: (t) => `${t.name} (${t.familyName}، ${t.levelLabel})`,
});
