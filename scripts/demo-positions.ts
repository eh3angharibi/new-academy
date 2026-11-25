/**
 * Realistic TEST data for «مشخصات شغل»: a catalogue of common management job titles and posts
 * in every company of the organisation tree. Everything it creates carries `legacy_id` «demo:…»,
 * so it can be removed without touching real data.
 *
 *   npx tsx scripts/demo-positions.ts            # create (skips what already exists)
 *   npx tsx scripts/demo-positions.ts --remove   # delete all demo titles, units and posts
 *
 * - Every company gets the general-management core (CEO, board, finance, HR, legal, planning, IT,
 *   commerce, procurement, PR, audit, accounting, secretariat, experts).
 * - Industry-specific posts follow the industry of the company's holding (production, finance,
 *   construction, tourism/transport, research, social).
 * - Each holding HQ («… (ستاد)») and the foundation's own HQ company get deputy divisions
 *   («معاونت …») with their managers inside, like a real head office.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { searchKey } from "../lib/normalize";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }) });
const DEMO = "demo:";

type Title = {
  name: string;
  family: string;
  level: 1 | 2 | 3 | 4;
  minYears?: number;
  requirements?: string;
  description?: string;
};

/** Foundation-wide catalogue (names are unique). Levels: 1 ارشد · 2 میانی · 3 پایه · 4 کارشناسی. */
const TITLES: Title[] = [
  // Senior management
  {
    name: "مدیرعامل",
    family: "مدیریت عامل",
    level: 1,
    minYears: 15,
    requirements: "حداقل کارشناسی ارشد در رشته‌های مدیریت، مهندسی یا اقتصاد؛ ۵ سال سابقه‌ی مدیریت ارشد",
    description: "اداره‌ی شرکت در چارچوب مصوبات هیئت مدیره و تحقق برنامه‌های راهبردی",
  },
  {
    name: "عضو هیئت مدیره",
    family: "اعضای هیئت مدیره",
    level: 1,
    minYears: 12,
    requirements: "حداقل کارشناسی ارشد؛ سابقه‌ی مدیریت ارشد یا تخصص مرتبط با صنعت شرکت",
  },
  {
    name: "معاون مالی و اقتصادی",
    family: "مالی",
    level: 1,
    minYears: 12,
    requirements: "کارشناسی ارشد حسابداری، مدیریت مالی یا اقتصاد",
  },
  {
    name: "معاون منابع انسانی و پشتیبانی",
    family: "توسعه منابع انسانی",
    level: 1,
    minYears: 12,
    requirements: "کارشناسی ارشد مدیریت منابع انسانی، مدیریت دولتی یا روانشناسی صنعتی",
  },
  {
    name: "معاون برنامه‌ریزی و توسعه",
    family: "برنامه‌ریزی",
    level: 1,
    minYears: 12,
    requirements: "کارشناسی ارشد مدیریت راهبردی، مهندسی صنایع یا اقتصاد",
  },
  {
    name: "معاون سرمایه‌گذاری",
    family: "تأمین سرمایه و سرمایه‌گذاری",
    level: 1,
    minYears: 12,
    requirements: "کارشناسی ارشد مدیریت مالی، اقتصاد یا مهندسی مالی",
  },
  {
    name: "معاون بهره‌برداری",
    family: "تولید، عملیات و بهره‌برداری",
    level: 1,
    minYears: 12,
    requirements: "کارشناسی ارشد مهندسی مرتبط با صنعت شرکت",
  },
  {
    name: "معاون فنی و مهندسی",
    family: "امور فنی",
    level: 1,
    minYears: 12,
    requirements: "کارشناسی ارشد مهندسی (عمران، مکانیک، برق یا مرتبط)",
  },
  // Middle management
  {
    name: "مدیر امور مالی",
    family: "مالی",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی حسابداری یا مدیریت مالی",
  },
  {
    name: "مدیر حسابرسی داخلی",
    family: "مالی",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی حسابداری؛ ترجیحاً عضویت در جامعه‌ی حسابداران رسمی",
  },
  {
    name: "مدیر منابع انسانی",
    family: "توسعه منابع انسانی",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی مدیریت منابع انسانی یا مدیریت دولتی",
  },
  {
    name: "مدیر امور حقوقی و قراردادها",
    family: "حقوقی",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی حقوق؛ آشنایی با قراردادهای تجاری و قانون کار",
  },
  {
    name: "مدیر برنامه‌ریزی و کنترل پروژه",
    family: "پروژه",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی مهندسی صنایع؛ مسلط به روش‌های کنترل پروژه",
  },
  {
    name: "مدیر برنامه‌ریزی و بودجه",
    family: "برنامه‌ریزی",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی اقتصاد، مهندسی صنایع یا مدیریت",
  },
  {
    name: "مدیر فناوری اطلاعات",
    family: "فناوری اطلاعات",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی مهندسی کامپیوتر یا فناوری اطلاعات",
  },
  {
    name: "مدیر بازرگانی و فروش",
    family: "بازرگانی و فروش",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی مدیریت بازرگانی یا رشته‌ی فنی مرتبط با محصول",
  },
  {
    name: "مدیر تدارکات و پشتیبانی",
    family: "تأمین، تدارکات و دارایی‌های فیزیکی",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی مدیریت، مهندسی صنایع یا لجستیک",
  },
  {
    name: "مدیر روابط عمومی",
    family: "روابط عمومی",
    level: 2,
    minYears: 6,
    requirements: "کارشناسی علوم ارتباطات، روزنامه‌نگاری یا مدیریت رسانه",
  },
  { name: "مدیر دفتر مدیرعامل", family: "دفاتر", level: 2, minYears: 6 },
  {
    name: "مدیر تولید",
    family: "تولید، عملیات و بهره‌برداری",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی مهندسی مرتبط با محصول",
  },
  {
    name: "مدیر ایمنی، بهداشت و محیط زیست (HSE)",
    family: "HSE (ایمنی، بهداشت و محیط زیست)",
    level: 2,
    minYears: 6,
    requirements: "کارشناسی مهندسی بهداشت حرفه‌ای، ایمنی یا محیط زیست",
  },
  {
    name: "مدیر تضمین و کنترل کیفیت",
    family: "کنترل و تضمین کیفیت",
    level: 2,
    minYears: 6,
    requirements: "کارشناسی مهندسی مرتبط؛ آشنایی با استانداردهای ISO",
  },
  {
    name: "مدیر فنی و مهندسی",
    family: "امور فنی",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی مهندسی مرتبط با صنعت شرکت",
  },
  {
    name: "مدیر سرمایه‌گذاری",
    family: "تأمین سرمایه و سرمایه‌گذاری",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی مدیریت مالی یا اقتصاد؛ گواهی‌نامه‌های بازار سرمایه",
  },
  {
    name: "مدیر ریسک",
    family: "مالی",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی ارشد مدیریت مالی، آمار یا اقتصاد",
  },
  { name: "مدیر املاک و مستغلات", family: "املاک و مستغلات", level: 2, minYears: 8 },
  { name: "مدیر عملیات", family: "تولید، عملیات و بهره‌برداری", level: 2, minYears: 8 },
  {
    name: "مدیر پژوهش و توسعه",
    family: "پژوهش و فناوری",
    level: 2,
    minYears: 8,
    requirements: "کارشناسی ارشد یا دکتری در رشته‌ی مرتبط",
  },
  { name: "مدیر مسئولیت اجتماعی", family: "مسئولیت اجتماعی و محرومیت‌زدایی", level: 2, minYears: 6 },
  { name: "دبیر کمیسیون معاملات", family: "اعضای کمیسیون‌های مناقصات", level: 2, minYears: 6 },
  // First-line management
  { name: "رئیس حسابداری", family: "مالی", level: 3, minYears: 5, requirements: "کارشناسی حسابداری" },
  { name: "رئیس امور کارکنان", family: "توسعه منابع انسانی", level: 3, minYears: 5 },
  { name: "رئیس امور قراردادها", family: "حقوقی", level: 3, minYears: 5, requirements: "کارشناسی حقوق" },
  { name: "رئیس دبیرخانه", family: "دفاتر", level: 3, minYears: 3 },
  { name: "سرپرست انبار", family: "تأمین، تدارکات و دارایی‌های فیزیکی", level: 3, minYears: 4 },
  { name: "سرپرست تولید", family: "تولید، عملیات و بهره‌برداری", level: 3, minYears: 5 },
  {
    name: "رئیس شبکه و زیرساخت",
    family: "فناوری اطلاعات",
    level: 3,
    minYears: 5,
    requirements: "کارشناسی مهندسی کامپیوتر؛ گواهی‌نامه‌های شبکه",
  },
  // Experts (non-managerial)
  {
    name: "کارشناس مالی",
    family: "مالی",
    level: 4,
    minYears: 2,
    requirements: "کارشناسی حسابداری یا مدیریت مالی",
  },
  { name: "کارشناس منابع انسانی", family: "توسعه منابع انسانی", level: 4, minYears: 2 },
  { name: "کارشناس حقوقی", family: "حقوقی", level: 4, minYears: 2, requirements: "کارشناسی حقوق" },
  { name: "کارشناس فناوری اطلاعات", family: "فناوری اطلاعات", level: 4, minYears: 2 },
  { name: "کارشناس برنامه‌ریزی", family: "برنامه‌ریزی", level: 4, minYears: 2 },
  { name: "کارشناس بازرگانی", family: "بازرگانی و فروش", level: 4, minYears: 2 },
  { name: "کارشناس روابط عمومی", family: "روابط عمومی", level: 4, minYears: 2 },
  { name: "کارشناس HSE", family: "HSE (ایمنی، بهداشت و محیط زیست)", level: 4, minYears: 2 },
  { name: "کارشناس سرمایه‌گذاری", family: "تأمین سرمایه و سرمایه‌گذاری", level: 4, minYears: 2 },
];

type Seat = [title: string, capacity: number];

/** General management present in every company. */
const CORE: Seat[] = [
  ["مدیرعامل", 1],
  ["عضو هیئت مدیره", 4],
  ["مدیر امور مالی", 1],
  ["رئیس حسابداری", 1],
  ["کارشناس مالی", 3],
  ["مدیر منابع انسانی", 1],
  ["کارشناس منابع انسانی", 2],
  ["مدیر امور حقوقی و قراردادها", 1],
  ["کارشناس حقوقی", 1],
  ["مدیر برنامه‌ریزی و بودجه", 1],
  ["مدیر فناوری اطلاعات", 1],
  ["کارشناس فناوری اطلاعات", 2],
  ["مدیر بازرگانی و فروش", 1],
  ["مدیر تدارکات و پشتیبانی", 1],
  ["مدیر روابط عمومی", 1],
  ["مدیر حسابرسی داخلی", 1],
  ["رئیس دبیرخانه", 1],
];

/** Extra posts by the holding's industry (matched on words in «صنعت»). */
const BY_INDUSTRY: { words: string[]; seats: Seat[] }[] = [
  {
    words: ["انرژی", "معدن", "صنعت", "غذا", "کشاورزی", "دامپروری"],
    seats: [
      ["مدیر تولید", 1],
      ["سرپرست تولید", 3],
      ["مدیر ایمنی، بهداشت و محیط زیست (HSE)", 1],
      ["کارشناس HSE", 2],
      ["مدیر تضمین و کنترل کیفیت", 1],
      ["مدیر فنی و مهندسی", 1],
      ["سرپرست انبار", 1],
    ],
  },
  {
    words: ["بانک", "بورس", "بیمه", "حسابرسی"],
    seats: [
      ["مدیر سرمایه‌گذاری", 1],
      ["کارشناس سرمایه‌گذاری", 3],
      ["مدیر ریسک", 1],
    ],
  },
  {
    words: ["راه", "شهر", "املاک"],
    seats: [
      ["مدیر فنی و مهندسی", 1],
      ["مدیر برنامه‌ریزی و کنترل پروژه", 1],
      ["مدیر املاک و مستغلات", 1],
      ["مدیر ایمنی، بهداشت و محیط زیست (HSE)", 1],
    ],
  },
  {
    words: ["گردشگری", "حمل"],
    seats: [
      ["مدیر عملیات", 1],
      ["مدیر ایمنی، بهداشت و محیط زیست (HSE)", 1],
    ],
  },
  {
    words: ["پژوهش", "تحقیق", "فناوری"],
    seats: [
      ["مدیر پژوهش و توسعه", 1],
      ["رئیس شبکه و زیرساخت", 1],
    ],
  },
  { words: ["محرومیت"], seats: [["مدیر مسئولیت اجتماعی", 1]] },
];

/** Deputy divisions of a head office, each with its posts. Their managers move out of the company level. */
const HQ_DIVISIONS: { name: string; seats: Seat[] }[] = [
  {
    name: "معاونت مالی و اقتصادی",
    seats: [
      ["معاون مالی و اقتصادی", 1],
      ["مدیر امور مالی", 1],
      ["مدیر حسابرسی داخلی", 1],
      ["رئیس حسابداری", 1],
      ["کارشناس مالی", 5],
    ],
  },
  {
    name: "معاونت منابع انسانی و پشتیبانی",
    seats: [
      ["معاون منابع انسانی و پشتیبانی", 1],
      ["مدیر منابع انسانی", 1],
      ["رئیس امور کارکنان", 1],
      ["کارشناس منابع انسانی", 4],
      ["مدیر تدارکات و پشتیبانی", 1],
      ["سرپرست انبار", 1],
    ],
  },
  {
    name: "معاونت برنامه‌ریزی و توسعه",
    seats: [
      ["معاون برنامه‌ریزی و توسعه", 1],
      ["مدیر برنامه‌ریزی و بودجه", 1],
      ["کارشناس برنامه‌ریزی", 3],
      ["مدیر فناوری اطلاعات", 1],
      ["کارشناس فناوری اطلاعات", 3],
    ],
  },
  {
    name: "معاونت سرمایه‌گذاری",
    seats: [
      ["معاون سرمایه‌گذاری", 1],
      ["مدیر سرمایه‌گذاری", 1],
      ["کارشناس سرمایه‌گذاری", 3],
      ["مدیر ریسک", 1],
    ],
  },
];
/** What stays directly under a head-office company (the rest lives in its divisions). */
const HQ_COMPANY_LEVEL: Seat[] = [
  ["مدیرعامل", 1],
  ["عضو هیئت مدیره", 4],
  ["مدیر دفتر مدیرعامل", 1],
  ["مدیر امور حقوقی و قراردادها", 1],
  ["رئیس امور قراردادها", 1],
  ["کارشناس حقوقی", 2],
  ["مدیر روابط عمومی", 1],
  ["کارشناس روابط عمومی", 2],
  ["دبیر کمیسیون معاملات", 1],
  ["رئیس دبیرخانه", 1],
];

const LEVEL_OF = new Map(TITLES.map((t) => [t.name, t.level]));

async function remove() {
  const demo = { legacyId: { startsWith: DEMO } };
  const posts = await db.workPost.deleteMany({ where: demo });
  const units = await db.orgUnit.deleteMany({ where: demo });
  const titles = await db.jobTitle.deleteMany({ where: demo });
  console.log(`removed ${posts.count} posts, ${units.count} units, ${titles.count} titles`);
}

async function create() {
  const families = new Map((await db.jobFamily.findMany()).map((f) => [f.name, f.id]));
  for (const t of TITLES) if (!families.has(t.family)) throw new Error(`job family «${t.family}» not seeded`);
  for (const s of [
    ...CORE,
    ...BY_INDUSTRY.flatMap((b) => b.seats),
    ...HQ_DIVISIONS.flatMap((d) => d.seats),
    ...HQ_COMPANY_LEVEL,
  ]) {
    if (!LEVEL_OF.has(s[0])) throw new Error(`unknown title in template: ${s[0]}`);
  }

  // 1. Catalogue.
  const existingTitles = new Map((await db.jobTitle.findMany()).map((t) => [searchKey(t.name), t.id]));
  const titleId = new Map<string, string>();
  let titlesCreated = 0;
  for (const [i, t] of TITLES.entries()) {
    let id = existingTitles.get(searchKey(t.name));
    if (!id) {
      id = (
        await db.jobTitle.create({
          data: {
            legacyId: `${DEMO}title:${i}`,
            name: t.name,
            familyId: families.get(t.family)!,
            level: t.level,
            minExperienceYears: t.minYears ?? null,
            requirements: t.requirements ?? null,
            description: t.description ?? null,
            sortOrder: (i + 1) * 10,
          },
        })
      ).id;
      titlesCreated += 1;
    }
    titleId.set(t.name, id);
  }

  // 2. Companies with their holding's industry; head offices get divisions.
  const units = await db.orgUnit.findMany();
  const byId = new Map(units.map((u) => [u.id, u]));
  const holdingOf = (id: string | null) => {
    for (let u = id ? byId.get(id) : undefined; u; u = u.parentId ? byId.get(u.parentId) : undefined) {
      if (u.kind === "holding") return u;
    }
    return undefined;
  };
  const isHq = (name: string) => name.includes("(ستاد)") || searchKey(name) === searchKey("بنیاد مستضعفان");

  const posts: {
    orgUnitId: string;
    jobTitleId: string;
    capacity: number;
    isTarget: boolean;
    legacyId: string;
    sortOrder: number;
  }[] = [];
  const addSeats = (unitId: string, seats: Seat[]) => {
    const seen = new Set<string>();
    seats.forEach(([title, capacity], i) => {
      if (seen.has(title)) return;
      seen.add(title);
      posts.push({
        orgUnitId: unitId,
        jobTitleId: titleId.get(title)!,
        capacity,
        // Managerial seats are succession targets (bylaws 3-3); experts are not.
        isTarget: (LEVEL_OF.get(title) ?? 4) <= 2,
        legacyId: `${DEMO}post:${unitId}:${titleId.get(title)}`,
        sortOrder: (i + 1) * 10,
      });
    });
  };

  let divisionsCreated = 0;
  for (const c of units.filter((u) => u.kind === "company")) {
    if (isHq(c.name)) {
      addSeats(c.id, HQ_COMPANY_LEVEL);
      for (const [i, d] of HQ_DIVISIONS.entries()) {
        const legacyId = `${DEMO}division:${c.id}:${i}`;
        let division = await db.orgUnit.findUnique({ where: { legacyId } });
        if (!division) {
          division = await db.orgUnit.create({
            data: { legacyId, parentId: c.id, kind: "division", name: d.name, sortOrder: (i + 1) * 10 },
          });
          divisionsCreated += 1;
        }
        addSeats(division.id, d.seats);
      }
    } else {
      const industry = holdingOf(c.parentId)?.industry ?? "";
      const extra = BY_INDUSTRY.filter((b) => b.words.some((w) => industry.includes(w))).flatMap(
        (b) => b.seats,
      );
      addSeats(c.id, [...CORE, ...extra]);
    }
  }

  const result = await db.workPost.createMany({ data: posts, skipDuplicates: true });
  console.log(
    `titles: ${titlesCreated} new (${TITLES.length} in catalogue) · divisions: ${divisionsCreated} new · posts: ${result.count} new of ${posts.length}`,
  );
}

(process.argv.includes("--remove") ? remove() : create())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
