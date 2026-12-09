import "server-only";
import { db } from "@/lib/db";
import { badRequest } from "@/lib/errors";
import type { XlsxBook } from "@/lib/xlsx-read";
import { searchKey } from "@/lib/normalize";
import { MANAGEMENT_LEVELS } from "@/modules/job-titles/levels";
import { jobTitleSchema } from "@/modules/job-titles/schema";
import { jobTitleService } from "@/modules/job-titles/service";
import { canNest, ORG_DOMAINS, ORG_OPERATING_MODELS, ORG_UNIT_KINDS, orgUnitKindLabel } from "@/modules/org-units/kinds";
import { orgUnitSchema } from "@/modules/org-units/schema";
import { orgUnitService } from "@/modules/org-units/service";
import { workPostSchema } from "@/modules/work-posts/schema";
import { workPostService } from "@/modules/work-posts/service";
import { created, num, pick, sheetRows, skipped, yesNo, type ImportRun } from "./core";
import { families, Lookup, namedLookup, pathKey, placeholderId, ROOT_NAME, splitPath, unitLookup, vocabularies } from "./refs";

/** Template 01: «واحدهای سازمانی» → «عناوین شغلی» → «پست‌ها». */
export const ORG_SHEETS = ["واحدهای سازمانی", "عناوین شغلی", "پست‌ها"];

const KIND_OPTIONS = ORG_UNIT_KINDS.map((k) => ({ value: k.key, label: k.label }));

export async function importOrg(book: XlsxBook, run: ImportRun) {
  const units = await unitLookup();
  const vocab = await vocabularies();
  const provinces = vocab("province", "استان");

  await run.each(sheetRows(book, "واحدهای سازمانی"), async (r) => {
    const parentPath = splitPath(r.get("مسیر واحد والد"));
    if (!parentPath.length) throw badRequest("«مسیر واحد والد» الزامی است");
    const parent = units.get(pathKey(parentPath));
    const isRoot = parentPath.length === 1 && searchKey(parentPath[0]) === searchKey(ROOT_NAME);
    const name = r.get("نام واحد");
    const path = pathKey(isRoot ? [name] : [...parentPath, name]);
    if (name && units.find(path)) return skipped(`«${path}» از قبل هست`);
    const values = orgUnitSchema.parse({
      parentId: parent.id,
      kind: pick(KIND_OPTIONS, r.get("نوع واحد"), "نوع واحد"),
      name,
      shortName: r.opt("نام کوتاه"),
      code: r.opt("کد"),
      industry: r.opt("صنعت"),
      domain: pick(ORG_DOMAINS, r.get("حوزه‌ی فعالیت"), "حوزه‌ی فعالیت"),
      operatingModel: pick(ORG_OPERATING_MODELS, r.get("نوع هلدینگ"), "نوع هلدینگ"),
      provinceId: provinces.maybe(r.get("استان"))?.id ?? null,
    });
    if (!canNest(values.kind, parent.kind)) {
      throw badRequest(`«${orgUnitKindLabel(values.kind)}» زیر «${orgUnitKindLabel(parent.kind)}» قرار نمی‌گیرد`);
    }
    let id = placeholderId();
    if (run.mode === "write") {
      id = (await orgUnitService.create(run.user, values)).id;
      await run.audit("org_units", id, `واحد «${path}» (ورود از اکسل)`, r);
    }
    units.set(path, { id, kind: values.kind });
    return created(path);
  }, { name: "نام واحد", kind: "نوع واحد", code: "کد", shortName: "نام کوتاه" });

  const titles = namedLookup("عنوان شغل", await db.jobTitle.findMany({ select: { id: true, name: true } }));
  const fams = await families();
  await run.each(sheetRows(book, "عناوین شغلی"), async (r) => {
    const name = r.get("عنوان شغل");
    if (name && titles.find(name)) return skipped(`«${name}» از قبل هست`);
    const values = jobTitleSchema.parse({
      name,
      familyId: fams.get(r.get("گروه شغلی")).id,
      level: pick(MANAGEMENT_LEVELS, r.get("سطح"), "سطح"),
      description: r.opt("شرح شغل"),
      requirements: r.opt("شرایط احراز"),
      minExperienceYears: num(r.get("حداقل سابقه (سال)")),
    });
    let id = placeholderId();
    if (run.mode === "write") {
      id = (await jobTitleService.create(run.user, values)).id;
      await run.audit("job_titles", id, `عنوان شغل «${name}» (ورود از اکسل)`, r);
    }
    titles.set(name, { id, name });
    return created(name);
  }, { name: "عنوان شغل", level: "سطح", minExperienceYears: "حداقل سابقه" });

  const posts = new Lookup<string>(
    "پست",
    (await db.workPost.findMany({ select: { id: true, orgUnitId: true, jobTitleId: true } })).map((p) => [
      `${p.orgUnitId}|${p.jobTitleId}`,
      p.id,
    ]),
  );
  await run.each(sheetRows(book, "پست‌ها"), async (r) => {
    const unitPath = pathKey(splitPath(r.get("مسیر واحد")));
    const unit = units.get(unitPath);
    const title = titles.get(r.get("عنوان شغل"));
    const label = `${title.name} — ${unitPath}`;
    if (posts.find(`${unit.id}|${title.id}`)) return skipped(`پست «${label}» از قبل هست`);
    const values = workPostSchema.parse({
      orgUnitId: unit.id,
      jobTitleId: title.id,
      code: r.opt("کد پست"),
      capacity: num(r.get("ظرفیت")),
      isTarget: yesNo(r.get("سمت هدف"), "سمت هدف"),
      notes: r.opt("یادداشت"),
    });
    let id = placeholderId();
    if (run.mode === "write") {
      id = (await workPostService.create(run.user, values)).id;
      await run.audit("work_posts", id, `پست «${label}» (ورود از اکسل)`, r);
    }
    posts.set(`${unit.id}|${title.id}`, id);
    return created(label);
  }, { capacity: "ظرفیت", code: "کد پست" });
}
