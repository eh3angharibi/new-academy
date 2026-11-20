import "server-only";
import { crudRoutes } from "@/lib/crud";
import { vocabularyKindByKey } from "./kinds";
import { personVocabularySchema, personVocabularyUpdateSchema } from "./schema";
import { personVocabularyService } from "./service";

/**
 * GET/POST /api/admin/person-vocabulary?kind=<key> and GET/PUT/DELETE …/<id>.
 * One flat endpoint for all ten kinds: `kind` travels in the query (list) or body (create).
 */
export const personVocabularyRoutes = crudRoutes({
  resource: "person_vocabulary",
  label: "مقدار",
  read: { permission: "admin.person_vocabulary" },
  createSchema: personVocabularySchema,
  updateSchema: personVocabularyUpdateSchema,
  service: personVocabularyService,
  summary: (r) => `${vocabularyKindByKey(r.kind)?.label ?? r.kind}: ${r.name}`,
});
