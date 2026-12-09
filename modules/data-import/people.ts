import "server-only";
import { db } from "@/lib/db";
import { badRequest } from "@/lib/errors";
import type { XlsxBook } from "@/lib/xlsx-read";
import { assignmentSchema } from "@/modules/assignments/schema";
import { assignmentService } from "@/modules/assignments/service";
import { EMPLOYMENT_STATUSES, PERSON_VOCABULARY_FIELDS } from "@/modules/people/constants";
import { personSchema } from "@/modules/people/schema";
import { personService } from "@/modules/people/service";
import { personVocabularySchema } from "@/modules/person-vocabulary/schema";
import { personVocabularyService } from "@/modules/person-vocabulary/service";
import { created, digits, num, pick, sheetRows, skipped, yesNo, type ImportRun, type ImportRow } from "./core";
import { entryPaths, Lookup, pathKey, peopleByNationalId, placeholderId, splitPath, unitLookup, vocabularies } from "./refs";

/** Template 02: «افراد» → «اتصال فرد و شغل». */
export const PEOPLE_SHEETS = ["افراد", "اتصال فرد و شغل"];

/** Fixed vocabularies: a value outside the list is an error; the others are added on import. */
const CLOSED_KINDS = new Set(["gender", "marital_status", "province"]);

const PERSON_LABELS = {
  firstName: "نام",
  lastName: "نام خانوادگی",
  nationalId: "کد ملی",
  mobile: "شماره موبایل",
  age: "سن",
  tenureNote: "سابقه",
  ...Object.fromEntries(PERSON_VOCABULARY_FIELDS.map((f) => [`${f.field}Id`, f.label])),
};

export async function importPeople(book: XlsxBook, run: ImportRun) {
  const vocab = await vocabularies();
  const people = await peopleByNationalId();

  /** A vocabulary item by name; open kinds get the item created (county under its province). */
  async function item(r: ImportRow, kind: string, label: string, parentId: string | null = null) {
    const name = r.get(label);
    if (!name) return null;
    const list = vocab(kind, label);
    const hit = list.find(name);
    if (hit) {
      if (kind === "county" && hit.parentId !== parentId) throw badRequest(`شهرستان «${name}» در استان انتخاب‌شده نیست`);
      return hit.id;
    }
    if (CLOSED_KINDS.has(kind)) throw badRequest(`${label} «${name}» در فهرست نیست`);
    if (kind === "county" && !parentId) throw badRequest("برای شهرستانِ تازه، استان را هم بنویسید");
    const values = personVocabularySchema.parse({ kind, name, parentId });
    let id = placeholderId();
    if (run.mode === "write") {
      id = (await personVocabularyService.create(run.user, values)).id;
      await run.audit("person_vocabulary_items", id, `${label}: «${name}» (ورود از اکسل)`, r);
    }
    list.set(name, { id, name, parentId });
    return id;
  }

  await run.each(sheetRows(book, "افراد"), async (r) => {
    const nationalId = digits(r.get("کد ملی"), 10);
    if (!nationalId) throw badRequest("«کد ملی» الزامی است");
    if (people.find(nationalId)) return skipped(`کد ملی ${nationalId} از قبل هست`);
    const ids: Record<string, string | null> = {};
    for (const f of PERSON_VOCABULARY_FIELDS) {
      if (f.kind === "county") continue;
      ids[`${f.field}Id`] = await item(r, f.kind, f.label);
    }
    ids.countyId = await item(r, "county", "شهرستان", ids.provinceId ?? null);
    const values = personSchema.parse({
      firstName: r.get("نام"),
      lastName: r.get("نام خانوادگی"),
      nationalId,
      mobile: r.opt("شماره موبایل"),
      age: num(r.get("سن")),
      tenureNote: r.opt("سابقه"),
      employmentStatus: pick(EMPLOYMENT_STATUSES, r.get("وضعیت اشتغال"), "وضعیت اشتغال"),
      ...ids,
    });
    const name = `${values.firstName} ${values.lastName}`;
    let id = placeholderId();
    if (run.mode === "write") {
      id = (await personService.create(run.user, values)).id;
      await run.audit("person_profiles", id, `پرونده‌ی «${name}» (ورود از اکسل)`, r);
    }
    people.set(nationalId, { id, nationalId, firstName: values.firstName, lastName: values.lastName });
    return created(`${name} (${nationalId})`);
  }, PERSON_LABELS);

  const units = await unitLookup();
  const paths = await entryPaths();
  const posts = new Lookup<{ id: string; label: string }>("پست");
  for (const p of await db.workPost.findMany({ select: { id: true, orgUnitId: true, jobTitle: { select: { name: true } } } })) {
    posts.set(`${p.orgUnitId}|${p.jobTitle.name}`, { id: p.id, label: p.jobTitle.name });
  }
  const existing = new Set(
    (await db.personJobAssignment.findMany({ select: { personId: true, workPostId: true, effectiveFrom: true } })).map(
      (a) => `${a.personId}|${a.workPostId}|${a.effectiveFrom.getTime()}`,
    ),
  );
  await run.each(sheetRows(book, "اتصال فرد و شغل"), async (r) => {
    const person = people.get(digits(r.get("کد ملی"), 10) ?? "");
    const unitPath = pathKey(splitPath(r.get("مسیر واحد")));
    const unit = units.get(unitPath);
    const post = posts.find(`${unit.id}|${r.get("عنوان شغل")}`);
    if (!post) throw badRequest(`پست «${r.get("عنوان شغل")}» در «${unitPath}» تعریف نشده است (قالب ۰۱، برگه‌ی پست‌ها)`);
    const values = assignmentSchema.parse({
      personId: person.id,
      workPostId: post.id,
      entryPathId: paths.maybe(r.get("نحوه‌ی ورود به مرکز"))?.id ?? null,
      isPrimary: yesNo(r.get("سمت اصلی"), "سمت اصلی"),
      effectiveFrom: r.get("از تاریخ"),
      effectiveTo: r.get("تا تاریخ"),
      centerApproved: yesNo(r.get("تأیید مرکز"), "تأیید مرکز"),
      notes: r.opt("یادداشت"),
    });
    const label = `${person.firstName} ${person.lastName} → ${post.label} — ${unitPath}`;
    const key = `${person.id}|${post.id}|${values.effectiveFrom.getTime()}`;
    if (existing.has(key)) return skipped(`«${label}» از همین تاریخ از قبل هست`);
    if (run.mode === "write") {
      const id = (await assignmentService.create(run.user, values)).id;
      await run.audit("person_job_assignments", id, `اتصال «${label}» (ورود از اکسل)`, r);
    }
    existing.add(key);
    return created(label);
  }, { effectiveFrom: "از تاریخ", effectiveTo: "تا تاریخ", personId: "کد ملی", workPostId: "پست" });
}
