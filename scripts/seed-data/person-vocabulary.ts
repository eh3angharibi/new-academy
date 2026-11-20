import type { PrismaClient } from "../../generated/prisma/client";
import { normalizeTitle, searchKey } from "../../lib/normalize";
import type { PersonVocabularyKey } from "../../modules/person-vocabulary/kinds";
import { DEFAULT_COUNTIES_BY_PROVINCE } from "./counties";
import { DEFAULT_FIELDS_OF_STUDY } from "./fields-of-study";
import { DEFAULT_UNIVERSITIES } from "./universities";

/**
 * Baseline values for every flat kind; admins edit them from the panel.
 * Counties are seeded separately (seedCounties) because each needs its province as parent.
 */
export const DEFAULT_PERSON_VOCABULARY: Partial<Record<PersonVocabularyKey, string[]>> = {
  gender: ["مرد", "زن"],
  marital_status: ["مجرد", "متأهل"],
  education_level: ["زیر دیپلم", "دیپلم", "کاردانی", "کارشناسی", "کارشناسی ارشد", "دکتری"],
  contract_type: [
    "استخدام رسمی",
    "استخدام پیمانی",
    "قرارداد کار دائم (غیرموقت)",
    "قرارداد کار موقت (مدت‌معین)",
    "قرارداد کار معین",
    "قرارداد کار ساعتی",
    "قرارداد کار نیمه‌وقت",
    "قرارداد کارمزدی",
    "قرارداد کارمزد ساعتی",
    "قرارداد پروژه‌ای",
    "قرارداد کارآموزی",
    "قرارداد مشاوره",
    "قرارداد پیمانکاری",
    "قرارداد تأمین نیروی انسانی",
    "قرارداد برون‌سپاری",
  ],
  recruitment_method: [
    "جذب داخلی (ارتقا، انتقال یا جابه‌جایی)",
    "فراخوان یا آگهی استخدام",
    "آزمون استخدامی",
    "مصاحبه و ارزیابی مستقیم",
    "معرفی و ارجاع کارکنان",
    "جذب از دانشگاه‌ها و مراکز آموزشی",
    "کارآموزی و جذب پس از دوره کارآموزی",
    "جذب از طریق مؤسسات کاریابی",
    "جذب از طریق شرکت تأمین نیروی انسانی",
    "شکار استعداد و جذب مستقیم نیروی متخصص",
    "جذب از نمایشگاه‌های کار و رویدادهای شغلی",
    "استخدام مجدد نیروی سابق",
    "جذب نیروی پروژه‌ای یا آزادکار",
  ],
  university_type: ["دولتی", "آزاد اسلامی", "پیام نور", "غیرانتفاعی", "علمی-کاربردی", "خارج از کشور"],
  field_of_study: DEFAULT_FIELDS_OF_STUDY,
  university: DEFAULT_UNIVERSITIES,
  province: [
    "تهران",
    "البرز",
    "اصفهان",
    "خراسان رضوی",
    "فارس",
    "آذربایجان شرقی",
    "آذربایجان غربی",
    "خوزستان",
    "مازندران",
    "گیلان",
    "کرمان",
    "سیستان و بلوچستان",
    "کرمانشاه",
    "همدان",
    "مرکزی",
    "قزوین",
    "قم",
    "گلستان",
    "هرمزگان",
    "یزد",
    "اردبیل",
    "زنجان",
    "لرستان",
    "کردستان",
    "بوشهر",
    "سمنان",
    "چهارمحال و بختیاری",
    "کهگیلویه و بویراحمد",
    "ایلام",
    "خراسان شمالی",
    "خراسان جنوبی",
  ],
};

/** Same normalisation and duplicate rule as the admin form (normalizeTitle + searchKey). */
function uniqueTitles(names: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of names) {
    const name = normalizeTitle(raw);
    const key = searchKey(name);
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

/**
 * Fills a kind only while it is still empty, so re-running the seed never brings back a value
 * an admin deleted or renamed.
 */
export async function seedPersonVocabulary(db: PrismaClient) {
  for (const [kind, names] of Object.entries(DEFAULT_PERSON_VOCABULARY)) {
    if ((await db.personVocabularyItem.count({ where: { kind } })) > 0) continue;
    await db.personVocabularyItem.createMany({
      data: uniqueTitles(names).map((name, i) => ({ kind, name, sortOrder: (i + 1) * 10 })),
      skipDuplicates: true,
    });
  }
  await seedCounties(db);
}

/**
 * Counties need their province as parent, so they run after the provinces and match them by
 * name (searchKey). Same rule: only while there are no counties at all. A province an admin
 * renamed or deleted is skipped with a note instead of failing the seed.
 */
async function seedCounties(db: PrismaClient) {
  if ((await db.personVocabularyItem.count({ where: { kind: "county" } })) > 0) return;
  const provinces = await db.personVocabularyItem.findMany({
    where: { kind: "province" },
    select: { id: true, name: true },
  });
  const provinceId = new Map(provinces.map((p) => [searchKey(p.name), p.id]));
  const seen = new Set<string>();
  const data: { kind: string; name: string; parentId: string; sortOrder: number }[] = [];
  for (const [province, counties] of Object.entries(DEFAULT_COUNTIES_BY_PROVINCE)) {
    const parentId = provinceId.get(searchKey(province));
    if (!parentId) {
      console.log(`  (province «${province}» not found — its counties were skipped)`);
      continue;
    }
    uniqueTitles(counties).forEach((name, i) => {
      if (seen.has(searchKey(name))) return; // county names are unique nationwide (kind, name)
      seen.add(searchKey(name));
      data.push({ kind: "county", name, parentId, sortOrder: (i + 1) * 10 });
    });
  }
  await db.personVocabularyItem.createMany({ data, skipDuplicates: true });
}
