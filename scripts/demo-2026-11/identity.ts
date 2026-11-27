/**
 * Fictitious identity data for the demo people (D-1802): national id with a valid check digit,
 * a mobile in the demo range 0912-0001-xxx (never one of the seeded demo accounts 0912000000x, so
 * the personal-panel auto-link never matches), province + one of its counties, and the person
 * vocabularies. Seeded per person, so every run gives the same values.
 */
import { app, nationalId } from "../scenario/common";
import type { PersonKey } from "./data";

const FEMALE = new Set<PersonKey>(["hanieh", "parisa"]);

/** mulberry32 on a string seed. */
function rng(seed: string) {
  let h = 1779033703;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 3432918353);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Plausible fields of study per job family (matched by substring in the vocabulary). */
const FIELDS: Record<string, string[]> = {
  hr: ["مدیریت", "روانشناسی", "منابع انسانی"],
  fin: ["حسابداری", "مالی", "اقتصاد", "حسابرسی"],
};
const DEGREES = ["کارشناسی", "کارشناسی ارشد", "دکتری"];

export async function identityOf(key: PersonKey, index: number, family: "hr" | "fin") {
  const db = await app();
  const r = rng(`DEMO-2026-11:${key}`);
  const pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)]!;
  const vocab = async (kind: string, name?: string) => {
    const rows = await db.personVocabularyItem.findMany({
      where: { kind, isActive: true, ...(name ? { name } : {}) },
      select: { id: true, name: true },
      orderBy: { sortOrder: "asc" },
    });
    return rows.length ? pick(rows) : null;
  };
  let nine = "";
  do nine = Array.from({ length: 9 }, () => String(Math.floor(r() * 10))).join("");
  while (/^(\d)\1+$/.test(nine) || nine.startsWith("000"));
  const province = await vocab("province");
  const counties = province
    ? await db.personVocabularyItem.findMany({ where: { kind: "county", parentId: province.id, isActive: true }, select: { id: true, name: true } })
    : [];
  const county = counties.length ? pick(counties) : null;
  return {
    values: {
      nationalId: nationalId(nine),
      mobile: `09120001${String(100 + index * 37 + Math.floor(r() * 30)).padStart(3, "0")}`,
      genderId: (await vocab("gender", FEMALE.has(key) ? "زن" : "مرد"))?.id ?? null,
      maritalStatusId: (await vocab("marital_status"))?.id ?? null,
      contractTypeId: (await vocab("contract_type"))?.id ?? null,
      educationLevelId: (await vocab("education_level", pick(DEGREES)))?.id ?? null,
      fieldOfStudyId: pick(
        await db.personVocabularyItem.findMany({
          where: { kind: "field_of_study", isActive: true, OR: FIELDS[family]!.map((w) => ({ name: { contains: w } })) },
          select: { id: true },
          orderBy: { sortOrder: "asc" },
        }),
      )?.id ?? null,
      universityId: (await vocab("university"))?.id ?? null,
      universityTypeId: (await vocab("university_type"))?.id ?? null,
      recruitmentMethodId: (await vocab("recruitment_method"))?.id ?? null,
      provinceId: province?.id ?? null,
      countyId: county?.id ?? null,
    },
    place: `${province?.name ?? "—"} / ${county?.name ?? "—"}`,
  };
}
