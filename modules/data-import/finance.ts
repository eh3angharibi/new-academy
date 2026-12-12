import "server-only";
import { db } from "@/lib/db";
import { badRequest } from "@/lib/errors";
import { searchKey } from "@/lib/normalize";
import type { XlsxBook } from "@/lib/xlsx-read";
import { CONTRACT_STATUSES, COST_CATEGORIES, COST_KINDS, CURRENCIES, SHARE_METHODS } from "@/modules/assessment-finance/kinds";
import { contractService } from "@/modules/assessment-finance/contracts";
import { costService } from "@/modules/assessment-finance/costs";
import { contractSchema, costSchema } from "@/modules/assessment-finance/schema";
import { created, digits, num, pick, read, sheetRows, skipped, type ImportRow, type ImportRun } from "./core";
import { Lookup, peopleByNationalId, placeholderId } from "./refs";

/** Template 06: «قراردادها» (+ «کانون‌های قرارداد») → «هزینه‌ها» (+ «سهم افراد»). */
export const FINANCE_SHEETS = ["قراردادها", "کانون‌های قرارداد", "هزینه‌ها", "سهم افراد"];

/** A cost has no natural key: `legacy_id` = «xlsx-cost:<centre code>:<the file's cost id>» (re-runs skip it). */
const costKey = (centerCode: string, id: string) => `xlsx-cost:${centerCode}:${id}`;

export async function importFinance(book: XlsxBook, run: ImportRun) {
  const centers = new Lookup(
    "کانونی با کد",
    (await db.assessmentCenter.findMany({ select: { id: true, code: true } })).map((c) => [c.code, c]),
  );
  /** «AC-1404-01 — عنوان» (the template's pick-list) or the bare code. */
  const center = (text: string) => centers.get(text.split(" — ")[0]!.trim());
  const people = await peopleByNationalId();
  const candidates = new Map(
    (await db.assessmentCandidate.findMany({ select: { id: true, centerId: true, personId: true } })).map((c) => [
      `${c.centerId}|${c.personId}`,
      c.id,
    ]),
  );
  const candidate = (centerId: string, nationalIdText: string) => {
    const person = people.get(digits(nationalIdText, 10) ?? "");
    const id = candidates.get(`${centerId}|${person.id}`);
    if (!id) throw badRequest(`«${person.firstName} ${person.lastName}» شرکت‌کننده‌ی این کانون نیست`);
    return id;
  };

  const covered = new Map<string, { centerId: string; amount?: string; basis?: string }[]>();
  const contractRows = sheetRows(book, "قراردادها");
  const numbersInFile = new Set(contractRows.map((r) => searchKey(r.get("شماره قرارداد"))));
  await run.each(sheetRows(book, "کانون‌های قرارداد"), async (r) => {
    const k = searchKey(r.get("شماره قرارداد"));
    if (!k) throw badRequest("«شماره قرارداد» الزامی است");
    if (!numbersInFile.has(k)) throw badRequest("شماره قرارداد این کانون باید در برگه‌ی «قراردادها» هم باشد");
    const row = { centerId: center(r.get("کد کانون")).id, amount: num(r.get("سهم مبلغ")), basis: r.opt("مبنای سهم") };
    covered.set(k, [...(covered.get(k) ?? []), row]);
    return read();
  });

  const contracts = new Lookup<{ id: string; centerIds: string[] }>("قراردادی با شماره");
  for (const c of await db.assessmentContract.findMany({ select: { id: true, number: true, centers: { select: { centerId: true } } } })) {
    contracts.set(c.number, { id: c.id, centerIds: c.centers.map((x) => x.centerId) });
  }
  await run.each(contractRows, async (r) => {
    const number = r.get("شماره قرارداد");
    if (number && contracts.find(number)) return skipped(`قرارداد ${number} از قبل هست؛ تغییر کانون‌ها و سهم‌ها از داخل سامانه انجام می‌شود`);
    const values = contractSchema.parse({
      number,
      title: r.get("عنوان"),
      provider: r.get("طرف قرارداد"),
      startDate: r.get("از تاریخ"),
      endDate: r.get("تا تاریخ"),
      totalAmount: num(r.get("مبلغ کل")),
      currency: pick(CURRENCIES, r.get("ارز"), "ارز"),
      status: pick(CONTRACT_STATUSES, r.get("وضعیت"), "وضعیت"),
      description: r.opt("شرح"),
      centers: covered.get(searchKey(number)) ?? [],
    });
    let id = placeholderId();
    if (run.mode === "write") {
      id = (await contractService.create(run.user, values)).id;
      await run.audit("assessment_contracts", id, `قرارداد ${number} (ورود از اکسل)`, r);
    }
    contracts.set(number, { id, centerIds: values.centers.map((c) => c.centerId) });
    return created(`${number} — ${values.centers.length} کانون`);
  }, { number: "شماره قرارداد", totalAmount: "مبلغ کل", centers: "کانون‌های قرارداد", startDate: "از تاریخ", endDate: "تا تاریخ" });

  const costs = await db.assessmentCenterCost.findMany({ where: { legacyId: { startsWith: "xlsx-cost:" } }, select: { legacyId: true } });
  const done = new Set(costs.map((c) => c.legacyId));
  /** Cost rows by the file's «شناسه‌ی هزینه», so shares can find their cost and centre. */
  const costRows = new Map<string, ImportRow>();
  for (const r of sheetRows(book, "هزینه‌ها")) costRows.set(searchKey(r.get("شناسه‌ی هزینه")), r);
  const shares = new Map<string, { candidateId: string; amount?: string }[]>();
  await run.each(sheetRows(book, "سهم افراد"), async (r) => {
    const k = searchKey(r.get("شناسه‌ی هزینه"));
    const cost = costRows.get(k);
    if (!cost) throw badRequest(`هزینه‌ای با شناسه‌ی «${r.get("شناسه‌ی هزینه")}» در برگه‌ی «هزینه‌ها» نیست`);
    const share = { candidateId: candidate(center(cost.get("کد کانون")).id, r.get("کد ملی")), amount: num(r.get("مبلغ سهم")) };
    shares.set(k, [...(shares.get(k) ?? []), share]);
    return read();
  });

  const ids = new Set<string>();
  await run.each(sheetRows(book, "هزینه‌ها"), async (r) => {
    const ref = r.get("شناسه‌ی هزینه");
    if (!ref) throw badRequest("«شناسه‌ی هزینه» الزامی است");
    if (ids.has(searchKey(ref))) throw badRequest("این شناسه‌ی هزینه دوبار آمده است");
    ids.add(searchKey(ref));
    const c = center(r.get("کد کانون"));
    const key = costKey(c.code, ref);
    if (done.has(key)) return skipped(`هزینه‌ی ${ref} از قبل ثبت شده است`);
    const contract = contracts.maybe(r.get("شماره قرارداد"));
    if (contract && !contract.centerIds.includes(c.id)) throw badRequest("این قرارداد کانونِ این هزینه را پوشش نمی‌دهد");
    const kind = pick(COST_KINDS, r.get("نوع هزینه"), "نوع هزینه");
    const values = costSchema.parse({
      centerId: c.id,
      contractId: contract?.id ?? null,
      kind,
      category: pick(COST_CATEGORIES, r.get("دسته"), "دسته"),
      title: r.get("عنوان"),
      amount: num(r.get("مبلغ")),
      currency: pick(CURRENCIES, r.get("ارز"), "ارز"),
      incurredOn: r.get("تاریخ"),
      candidateId: kind === "direct" && r.get("کد ملی فرد") ? candidate(c.id, r.get("کد ملی فرد")) : null,
      method: pick(SHARE_METHODS, r.get("روش تقسیم"), "روش تقسیم") ?? "",
      shares: kind === "shared" ? (shares.get(searchKey(ref)) ?? []) : [],
      note: r.opt("یادداشت"),
    });
    if (run.mode === "write") {
      const id = (await costService.create(run.user, values)).id;
      await db.assessmentCenterCost.update({ where: { id }, data: { legacyId: key } });
      await run.audit("assessment_center_costs", id, `هزینه‌ی «${values.title}» کانون ${c.code} (ورود از اکسل)`, r);
    }
    done.add(key);
    return created(`${ref} — ${values.title}`);
  }, { centerId: "کد کانون", kind: "نوع هزینه", category: "دسته", amount: "مبلغ", candidateId: "کد ملی فرد", method: "روش تقسیم", shares: "سهم افراد" });
}
