import "server-only";
import { crudRoutes } from "@/lib/crud";
import { criterionService } from "./criteria-service";
import { criterionSchema, reviewSchema } from "./schema";
import { reviewService } from "./service";

const RULE = { permission: "admin.assessment_center" } as const;

/** GET/POST /api/admin/center-review-criteria and GET/PUT/DELETE …/<id>. */
export const criterionRoutes = crudRoutes({
  resource: "center_review_criteria",
  label: "معیار کیفیت کانون",
  read: RULE,
  createSchema: criterionSchema,
  updateSchema: criterionSchema,
  service: criterionService,
  summary: (r) => r.title,
});

/** GET/POST /api/admin/center-reviews and GET/PUT/DELETE …/<id>. */
export const reviewRoutes = crudRoutes({
  resource: "center_reviews",
  label: "فرم ارزیابی کیفیت کانون",
  read: RULE,
  createSchema: reviewSchema,
  updateSchema: reviewSchema,
  service: reviewService,
  summary: (r) => `${r.respondentTypeLabel}: ${r.respondent}`,
});
