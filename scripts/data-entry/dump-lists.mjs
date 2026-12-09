/**
 * Dumps the pick-lists of the data-entry templates (docs/data-entry) from the dev DB. Read-only.
 *   node scripts/data-entry/dump-lists.mjs <out.json>
 * Then: python scripts/data-entry/build_templates.py <out.json> docs/data-entry  (needs openpyxl)
 */
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const require = createRequire(process.cwd() + "/package.json");
require("dotenv/config");
const { Client } = require("pg");
const c = new Client({ connectionString: process.env.DATABASE_URL.replace(/\?schema=.*/, "") });
await c.connect();
const q = async (s) => (await c.query(s)).rows;
const real = (t) => `coalesce(${t}.legacy_id,'') not like 'demo:%'`;
const out = {
  vocab: await q(`select kind, name from person_vocabulary_items v where is_active order by kind, sort_order, name`),
  families: await q(`select name from job_families where is_active order by sort_order, name`),
  titles: await q(`select t.name from job_titles t where t.is_active and ${real("t")} order by t.name`),
  entryPaths: await q(`select name from assignment_entry_paths where is_active order by sort_order, name`),
  scales: await q(`select name from rating_scales where is_active order by name`),
  competencies: await q(`select name from competencies where is_active order by sort_order, name`),
  models: await q(`select distinct on (lineage_id) name from competency_models where status <> 'archived' order by lineage_id, version desc`),
  tools: await q(`select name from assessment_tools where is_active order by sort_order, name`),
  courses: await q(`select title as name from learning_courses where is_active order by sort_order, title`),
  centers: await q(`select code || ' — ' || title as name from assessment_centers order by code`),
  /** Current (latest, not archived) models with their items, pre-filled so real expectations can be given. */
  modelRows: await q(`with m as (select distinct on (lineage_id) * from competency_models where status <> 'archived' order by lineage_id, version desc)
    select m.name, m.status, m.levels, m.approval_ref, m.description, f.name family, e.name entry_path from m
    left join job_families f on f.id = m.family_id left join assignment_entry_paths e on e.id = m.entry_path_id order by m.name`),
  modelItems: await q(`with m as (select distinct on (lineage_id) * from competency_models where status <> 'archived' order by lineage_id, version desc)
    select m.name model, c.name competency, i.expected_score, i.weight, i.is_required from m
    join competency_model_items i on i.model_id = m.id join competencies c on c.id = i.competency_id order by m.name, i.sort_order`),
  units: await q(`with recursive t as (select id, name, name::text path, legacy_id from org_units where parent_id is null union all select u.id, u.name, t.path || ' / ' || u.name, u.legacy_id from org_units u join t on u.parent_id=t.id) select path from t where ${real("t")} order by path`),
};
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])));
await c.end();
