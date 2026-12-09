import "server-only";
import { db } from "@/lib/db";
import { badRequest } from "@/lib/errors";
import type { XlsxBook } from "@/lib/xlsx-read";
import { COMPETENCY_CATEGORIES, competencyCategoryOf, SCORING_MODES } from "@/modules/competencies/categories";
import { competencySchema } from "@/modules/competencies/schema";
import { competencyService } from "@/modules/competencies/service";
import { competencyModelSchema, modelStatusActionSchema } from "@/modules/competency-models/schema";
import { competencyModelService, getModelDto } from "@/modules/competency-models/service";
import { changeModelStatus } from "@/modules/competency-models/workflow";
import { MANAGEMENT_LEVELS } from "@/modules/job-titles/levels";
import { searchKey } from "@/lib/normalize";
import { created, levelsOf, num, pick, read, sheetRows, skipped, updated, yesNo, type ImportRow, type ImportRun } from "./core";
import { competencies, entryPaths, families, namedLookup, placeholderId } from "./refs";

/** Template 03: «شایستگی‌ها» (+ «شاخص‌های رفتاری») → «مدل‌های شایستگی» (+ «شایستگی‌های مدل»). */
export const COMPETENCY_SHEETS = ["شایستگی‌ها", "شاخص‌های رفتاری", "مدل‌های شایستگی", "شایستگی‌های مدل"];

type Item = { competencyId: string; expectedScore?: string; weight?: string; isRequired?: boolean };

export async function importCompetencies(book: XlsxBook, run: ImportRun) {
  const comps = await competencies();
  const scales = namedLookup("مقیاس", await db.ratingScale.findMany({ select: { id: true, name: true } }));

  // Indicators first: a new competency is created with its own, an existing one gets them appended.
  const indicators = new Map<string, { first: ImportRow; list: { order: number; text: string }[] }>();
  await run.each(sheetRows(book, "شاخص‌های رفتاری"), async (r) => {
    const name = r.get("نام شایستگی");
    const text = r.get("متن شاخص");
    if (!name || !text) throw badRequest("«نام شایستگی» و «متن شاخص» الزامی‌اند");
    const k = searchKey(name);
    const group = indicators.get(k) ?? { first: r, list: [] };
    group.list.push({ order: Number(num(r.get("ترتیب")) ?? 1000 + r.row), text });
    indicators.set(k, group);
    return read();
  });
  const textsOf = (name: string) =>
    (indicators.get(searchKey(name))?.list ?? []).sort((a, b) => a.order - b.order).map((i) => i.text);

  const fresh = new Set<string>();
  await run.each(sheetRows(book, "شایستگی‌ها"), async (r) => {
    const name = r.get("نام شایستگی");
    if (name && comps.find(name)) return skipped(`«${name}» از قبل هست`);
    const category = pick(COMPETENCY_CATEGORIES, r.get("دسته"), "دسته");
    const values = competencySchema.parse({
      name,
      code: r.opt("کد"),
      category,
      scoring: pick(SCORING_MODES, r.get("نحوه‌ی امتیازدهی"), "نحوه‌ی امتیازدهی") ??
        (category ? competencyCategoryOf(category).defaultScoring : undefined),
      scaleId: scales.maybe(r.get("مقیاس"))?.id ?? null,
      description: r.opt("تعریف"),
      indicators: textsOf(name).map((text) => ({ text })),
    });
    let id = placeholderId();
    if (run.mode === "write") {
      id = (await competencyService.create(run.user, values)).id;
      await run.audit("competencies", id, `شایستگی «${name}» (ورود از اکسل)`, r);
    }
    comps.set(name, { id, name, scoring: values.scoring });
    fresh.add(searchKey(name));
    return created(name);
  }, { name: "نام شایستگی", code: "کد", category: "دسته", scoring: "نحوه‌ی امتیازدهی", indicators: "شاخص‌ها" });

  // Indicators of competencies that already exist: appended (a text already there is not repeated).
  const groups = [...indicators.entries()].filter(([k]) => !fresh.has(k)).map(([, g]) => g.first);
  await run.each(groups, async (r) => {
    const comp = comps.get(r.get("نام شایستگی"));
    const dto = await competencyService.get(run.user, comp.id);
    if (!dto) throw badRequest(`شایستگی «${comp.name}» پیدا نشد`);
    const before = dto.indicators;
    const have = new Set(before.map(searchKey));
    const add = textsOf(comp.name).filter((t) => !have.has(searchKey(t)));
    if (!add.length) return skipped(`شاخص‌های «${comp.name}» از قبل هست`);
    if (run.mode === "write") {
      const values = competencySchema.parse({ ...dto, indicators: [...before, ...add].map((text) => ({ text })) });
      await competencyService.update(run.user, comp.id, values);
      await run.audit("competencies", comp.id, `${add.length} شاخص رفتاری به «${comp.name}» (ورود از اکسل)`, r, "update");
    }
    return updated(`${add.length} شاخص رفتاری به «${comp.name}»`);
  }, { indicators: "شاخص‌ها" });

  await importModels(book, run, comps);
}

async function importModels(book: XlsxBook, run: ImportRun, comps: Awaited<ReturnType<typeof competencies>>) {
  const fams = await families();
  const paths = await entryPaths();
  const latest = new Map<string, { id: string; status: string }>();
  for (const m of await db.competencyModel.findMany({
    select: { id: true, name: true, status: true, lineageId: true, version: true },
    orderBy: { version: "asc" },
  })) {
    latest.set(searchKey(m.name), { id: m.id, status: m.status }); // the last (highest) version wins
  }

  const items = new Map<string, Item[]>();
  await run.each(sheetRows(book, "شایستگی‌های مدل"), async (r) => {
    const model = r.get("نام مدل");
    if (!model) throw badRequest("«نام مدل» الزامی است");
    const item: Item = {
      competencyId: comps.get(r.get("نام شایستگی")).id,
      expectedScore: num(r.get("نمره‌ی مورد انتظار")),
      weight: num(r.get("وزن")),
      isRequired: yesNo(r.get("الزامی"), "الزامی"),
    };
    const k = searchKey(model);
    if ((items.get(k) ?? []).some((i) => i.competencyId === item.competencyId)) throw badRequest("این شایستگی برای این مدل دوبار آمده است");
    items.set(k, [...(items.get(k) ?? []), item]);
    return read();
  });

  const seen = new Set<string>();
  await run.each(sheetRows(book, "مدل‌های شایستگی"), async (r) => {
    const name = r.get("نام مدل");
    const k = searchKey(name);
    if (seen.has(k)) throw badRequest("این مدل دوبار آمده است");
    seen.add(k);
    const current = latest.get(k);
    if (current && current.status !== "draft") {
      return skipped(`«${name}» تأییدشده/بایگانی است؛ تغییر آن فقط با «نسخه‌ی تازه» در سامانه`);
    }
    const before = current ? await getModelDto(current.id) : null;
    const values = competencyModelSchema.parse({
      name,
      familyId: fams.maybe(r.get("گروه شغلی"))?.id ?? null,
      levels: levelsOf(r, MANAGEMENT_LEVELS),
      entryPathId: paths.maybe(r.get("نحوه‌ی ورود به مرکز"))?.id ?? null,
      description: r.opt("شرح"),
      items: items.get(k) ?? before?.items.map((i) => ({ ...i, expectedScore: i.expectedScore ?? undefined })) ?? [],
    });
    const approvedAt = r.get("تاریخ تصویب");
    const approve = approvedAt
      ? modelStatusActionSchema.parse({ action: "approve", approvedAt, approvalRef: r.opt("مرجع تصویب") })
      : null;
    if (!approve && r.get("مرجع تصویب")) throw badRequest("برای تصویب، «تاریخ تصویب» را هم بنویسید");
    let id = current?.id ?? placeholderId();
    if (run.mode === "write") {
      id = current
        ? (await competencyModelService.update(run.user, current.id, values)).id
        : (await competencyModelService.create(run.user, values)).id;
      await run.audit("competency_models", id, `مدل «${name}» (ورود از اکسل)`, r, current ? "update" : "create");
      if (approve) {
        await changeModelStatus(id, approve);
        await run.audit("competency_models", id, `تصویب مدل «${name}» (ورود از اکسل)`, r, "update");
      }
    }
    const what = `${name} — ${values.items.length} شایستگی${approve ? "، تصویب" : ""}`;
    return current ? updated(what) : created(what);
  }, { name: "نام مدل", items: "شایستگی‌های مدل", levels: "سطوح", approvedAt: "تاریخ تصویب" });

  for (const k of items.keys()) {
    if (!seen.has(k)) {
      run.fail("شایستگی‌های مدل", null, "مدلی در این برگه آمده که در برگه‌ی «مدل‌های شایستگی» نیست؛ هر مدل باید آن‌جا هم یک ردیف داشته باشد");
    }
  }
}
