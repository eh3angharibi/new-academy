/**
 * TEST data for assessment-centre finance (step 7f, D-1401..D-1408). Local dev/test DB only.
 * Everything is marked TEST-ASSESSMENT-FINANCE (names, codes, legacy_id) and points only at test
 * records or read-only references (one catalogue job title). Written through the finance, centre
 * and candidate services, so the same validation as the admin forms applies.
 *
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/test-assessment-finance.ts           # create (re-creates)
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/test-assessment-finance.ts --remove  # delete only this data
 *
 * Story: one contract (1,500,000,000 IRR) covers two test centres (1,200,000,000 + 300,000,000,
 * with a basis). Centre 01 has three fictitious candidates, two direct costs, an equal-split
 * assessor fee, a manual venue split, an equal split with a remainder and no contract, and a void
 * cost — so active costs (850,000,001) differ from the centre's contract share (1,200,000,000).
 */
import "dotenv/config";
import { adminUser, app } from "./scenario/common";

const P = "TEST-ASSESSMENT-FINANCE";
const LID = `${P}:`;

async function assertSafeDb() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1", "::1"].includes(url.hostname)) {
    throw new Error(`Refusing to write: DB host «${url.hostname}» / NODE_ENV «${process.env.NODE_ENV}» is not a local dev/test DB`);
  }
}

async function remove() {
  const db = await app();
  const centres = (await db.assessmentCenter.findMany({ where: { legacyId: { startsWith: LID } }, select: { id: true } })).map((c) => c.id);
  const people = (await db.personProfile.findMany({ where: { legacyId: { startsWith: LID } }, select: { id: true } })).map((p) => p.id);
  await db.assessmentCenterCost.deleteMany({ where: { centerId: { in: centres } } });
  await db.assessmentContractCenter.deleteMany({ where: { centerId: { in: centres } } });
  await db.assessmentContract.deleteMany({ where: { legacyId: { startsWith: LID } } });
  await db.personEvent.deleteMany({ where: { personId: { in: people } } });
  await db.assessmentCandidate.deleteMany({ where: { centerId: { in: centres } } });
  await db.assessmentCenter.deleteMany({ where: { id: { in: centres } } });
  await db.assignmentEntryPath.deleteMany({ where: { legacyId: { startsWith: LID } } });
  await db.personProfile.deleteMany({ where: { id: { in: people } } });
}

async function create() {
  const db = await app();
  const user = await adminUser();
  const { entryPathSchema } = await import("../modules/entry-paths/schema");
  const { entryPathService } = await import("../modules/entry-paths/service");
  const { personSchema } = await import("../modules/people/schema");
  const { personService } = await import("../modules/people/service");
  const { centerSchema } = await import("../modules/assessment-centers/schema");
  const { centerService } = await import("../modules/assessment-centers/service");
  const { candidateSchema } = await import("../modules/assessment-candidates/schema");
  const { candidateService } = await import("../modules/assessment-candidates/service");
  const { contractSchema, costSchema } = await import("../modules/assessment-finance/schema");
  const { contractService } = await import("../modules/assessment-finance/contracts");
  const { costService } = await import("../modules/assessment-finance/costs");

  const target = await db.jobTitle.findFirstOrThrow({
    where: { name: "مدیر منابع انسانی", isActive: true, NOT: { legacyId: { startsWith: "scn:" } } },
  });
  const path = await entryPathService.create(user, entryPathSchema.parse({
    name: `${P} — مسیر آزمایشی مالی کانون`, kind: "appointment", status: "running", description: P,
  }));
  await db.assignmentEntryPath.update({ where: { id: path.id }, data: { legacyId: `${LID}path` } });

  const centres: Record<string, string> = {};
  for (const [key, title, start] of [["01", "کانون آزمایشی مالی ۱", "1405/08/20"], ["02", "کانون آزمایشی مالی ۲", "1405/09/10"]] as const) {
    const c = await centerService.create(user, centerSchema.parse({
      code: `${P}-${key}`, title: `${P} — ${title}`, entryPathId: path.id, startDate: start, endDate: start,
      status: "running", description: P,
    }));
    await db.assessmentCenter.update({ where: { id: c.id }, data: { legacyId: `${LID}centre-${key}` } });
    centres[key] = c.id;
  }

  const cands: string[] = [];
  for (const [i, first] of ["آزمون‌یار یکم", "آزمون‌یار دوم", "آزمون‌یار سوم"].entries()) {
    const p = await personService.create(user, personSchema.parse({ firstName: first, lastName: `(${P})`, tenureNote: P }));
    await db.personProfile.update({ where: { id: p.id }, data: { legacyId: `${LID}person-${i + 1}` } });
    const c = await candidateService.create(user, candidateSchema.parse({
      centerId: centres["01"], personId: p.id, targetJobTitleId: target.id, status: "present",
      nominationLetterNo: `${P}-${i + 1}`,
    }));
    await db.assessmentCandidate.update({ where: { id: c.id }, data: { legacyId: `${LID}cand-${i + 1}` } });
    cands.push(c.id);
  }

  const k = await contractService.create(user, contractSchema.parse({
    number: `${P}-K01`, title: `${P} — قرارداد برگزاری دو کانون`, provider: `${P} — مؤسسه‌ی ارزیابی ساختگی`,
    startDate: "1405/08/01", endDate: "1405/12/29", totalAmount: 1_500_000_000, currency: "IRR", status: "active",
    description: "قرارداد آزمایشی؛ سهم هر کانون صریح و با مبنا ثبت شده است",
    centers: [
      { centerId: centres["01"], amount: 1_200_000_000, basis: "۴۰ نفر-روز از ۵۰ نفر-روز قرارداد" },
      { centerId: centres["02"], amount: 300_000_000, basis: "۱۰ نفر-روز از ۵۰ نفر-روز قرارداد" },
    ],
  }));
  await db.assessmentContract.update({ where: { id: k.id }, data: { legacyId: `${LID}contract` } });

  const costIds: Record<string, string> = {};
  const cost = async (key: string, v: Record<string, unknown>) => {
    const r = await costService.create(user, costSchema.parse({ centerId: centres["01"], currency: "IRR", incurredOn: "1405/08/20", ...v }));
    await db.assessmentCenterCost.update({ where: { id: r.id }, data: { legacyId: `${LID}cost-${key}` } });
    costIds[key] = r.id;
    return r.id;
  };
  const all = cands.map((candidateId) => ({ candidateId, amount: null }));
  await cost("test-1", { contractId: k.id, kind: "direct", category: "assessment_test", title: `${P} — آزمون روانشناختی اختصاصی (نفر ۱)`, amount: 45_000_000, candidateId: cands[0] });
  await cost("test-2", { contractId: k.id, kind: "direct", category: "assessment_test", title: `${P} — آزمون روانشناختی اختصاصی (نفر ۲)`, amount: 45_000_000, candidateId: cands[1] });
  await cost("assessor", { contractId: k.id, kind: "shared", category: "assessor_fee", title: `${P} — حق‌الزحمه‌ی ارزیابان`, amount: 600_000_000, method: "equal", shares: all });
  await cost("venue", {
    contractId: k.id, kind: "shared", category: "venue", title: `${P} — اجاره‌ی سالن (به نسبت روزهای حضور)`, amount: 150_000_000, method: "manual",
    shares: [{ candidateId: cands[0], amount: 60_000_000 }, { candidateId: cands[1], amount: 50_000_000 }, { candidateId: cands[2], amount: 40_000_000 }],
    note: "تقسیم دستیِ تأییدشده: ۳ روز، ۲٫۵ روز و ۲ روز حضور",
  });
  await cost("catering", { kind: "shared", category: "catering", title: `${P} — پذیرایی (بدون قرارداد)`, amount: 10_000_001, method: "equal", shares: all });
  const dup = await cost("duplicate", { contractId: k.id, kind: "shared", category: "execution", title: `${P} — خدمات اجرایی (ثبت تکراری)`, amount: 50_000_000, method: "equal", shares: all });
  const d = (await costService.get(user, dup))!;
  await costService.update(user, dup, costSchema.parse({
    centerId: centres["01"], contractId: k.id, kind: "shared", category: "execution", title: d.title, amount: d.amount, currency: "IRR",
    incurredOn: "1405/08/20", method: "equal", shares: all, status: "void", voidReason: "ثبت تکراری؛ همان هزینه در حق‌الزحمه آمده است",
  }));

  console.log(JSON.stringify({ path: path.id, centres, candidates: cands, contract: k.id, costs: costIds }, null, 1));
}

async function main() {
  await assertSafeDb();
  await remove();
  if (process.argv.includes("--remove")) return console.log("removed");
  await create();
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => (await app()).$disconnect());
