import "server-only";
import { crudRoutes } from "@/lib/crud";
import { ratingScaleSchema } from "./schema";
import { ratingScaleService } from "./service";

/** GET/POST /api/admin/rating-scales and GET/PUT/DELETE …/<id>. */
export const ratingScaleRoutes = crudRoutes({
  resource: "rating_scales",
  label: "مقیاس سطح‌بندی",
  read: { permission: "admin.competencies" },
  createSchema: ratingScaleSchema,
  updateSchema: ratingScaleSchema,
  service: ratingScaleService,
  summary: (r) => r.name,
});
